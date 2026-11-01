import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SubmissionService } from './submission.service';

interface JoinTimerPayload {
  submissionId: string;
  studentId: string;
}

@WebSocketGateway({
  cors: { origin: ['http://localhost:3000', 'http://localhost:8080'], credentials: true },
})
export class SubmissionTimerGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly intervals = new Map<string, ReturnType<typeof setInterval>>();

  constructor(private readonly submissionService: SubmissionService) {}

  @SubscribeMessage('timer:join')
  async joinTimer(client: Socket, payload: JoinTimerPayload) {
    this.stopTimer(client.id);

    if (
      !payload ||
      typeof payload.submissionId !== 'string' ||
      typeof payload.studentId !== 'string'
    ) {
      client.emit('timer:error', { message: 'submissionId and studentId are required' });
      return;
    }

    try {
      const snapshot = await this.submissionService.getTimer(
        payload.submissionId,
        payload.studentId,
      );
      client.emit('timer:tick', snapshot);

      if (snapshot.remainingSeconds === 0) {
        client.emit('timer:expired', snapshot);
        return;
      }

      const interval = setInterval(async () => {
        const serverTime = new Date();
        const remainingSeconds = Math.max(
          0,
          Math.ceil((snapshot.endsAt.getTime() - serverTime.getTime()) / 1000),
        );
        const tick = { ...snapshot, serverTime, remainingSeconds };
        client.emit('timer:tick', tick);

        if (remainingSeconds === 0) {
          client.emit('timer:expired', tick);
          this.stopTimer(client.id);
        }
      }, 1000);

      this.intervals.set(client.id, interval);
    } catch (error) {
      client.emit('timer:error', {
        message: error instanceof Error ? error.message : 'Unable to start timer',
      });
    }
  }

  @SubscribeMessage('timer:leave')
  leaveTimer(client: Socket) {
    this.stopTimer(client.id);
  }

  handleConnection(client: Socket) {
    this.stopTimer(client.id);
  }

  handleDisconnect(client: Socket) {
    this.stopTimer(client.id);
  }

  private stopTimer(clientId: string) {
    const interval = this.intervals.get(clientId);
    if (interval) clearInterval(interval);
    this.intervals.delete(clientId);
  }
}
