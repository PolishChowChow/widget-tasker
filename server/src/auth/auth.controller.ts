import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentSession, CurrentUser, Public } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import { API_V1 } from '../api-version.js';
import type { AccountSession, AccountUser } from './account-user.js';
import {
  type SignIn,
  signInSchema,
  type SignUp,
  signUpSchema,
} from './auth.schemas.js';
import { toSessionResponse } from './auth.response.js';
import { AuthService } from './auth.service.js';

/**
 * Email + password accounts, the contract the app calls
 * (mobile/src/features/auth/password/passwordApi.ts):
 *   POST /api/v1/auth/password/sign-up  { name?, email, password } → 201 Session, 409, 400
 *   POST /api/v1/auth/password/sign-in  { email, password }        → 200 Session, 401, 429
 *   POST /api/v1/auth/sign-out          (Bearer)                   → 204
 *   GET  /api/v1/auth/me                (Bearer)                   → Session without the token
 */
@Controller({ path: 'auth', version: API_V1 })
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('password/sign-up')
  async signUp(@Body({ schema: signUpSchema }) body: SignUp) {
    const { token, user } = await this.auth.signUp(body);
    return toSessionResponse(user, token);
  }

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('password/sign-in')
  @HttpCode(HttpStatus.OK) // creates nothing the client addresses: 200, not 201
  async signIn(@Body({ schema: signInSchema }) body: SignIn) {
    const { token, user } = await this.auth.signIn(body);
    return toSessionResponse(user, token);
  }

  /** Ends this device's session; the token stops working at once. */
  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  signOut(@CurrentSession() session: AccountSession) {
    return this.auth.signOut(session.id);
  }

  @Get('me')
  me(@CurrentUser() user: AccountUser) {
    return toSessionResponse(user);
  }
}
