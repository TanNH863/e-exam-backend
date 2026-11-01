import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database.provider';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';
import dotenv from "dotenv";

dotenv.config();

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (user && (await bcrypt.compare(password, user.passwordHash))) {
      const { passwordHash, ...userInfo } = user;
      return userInfo;
    }
    return null;
  }

  signToken(payload: object, expiresIn: SignOptions['expiresIn'] = '1h'): string {
    return jwt.sign(payload, this.getJwtSecret(), { expiresIn });
  }

  verifyToken(token: string): any | null {
    try {
      return jwt.verify(token, this.getJwtSecret());
    } catch {
      return null;
    }
  }

  private getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }
    return secret;
  }
}
