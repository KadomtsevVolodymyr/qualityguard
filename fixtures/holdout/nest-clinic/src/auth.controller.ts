import { Body, Controller, HttpCode, Inject, Post, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Knex } from 'knex';
import { Public } from './auth.guard';
import { DB } from './database';

class LoginDto {
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password: string;
}

@Controller('auth')
export class AuthController {
  private readonly dummyHash = argon2.hash('timing-equaliser-value');

  constructor(
    @Inject(DB) private readonly db: Knex,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    const user = await this.db('users')
      .select('id', 'role', 'password_hash')
      .where({ email: body.email.toLowerCase() })
      .first();
    const matches = await argon2.verify(user?.password_hash ?? (await this.dummyHash), body.password);
    if (!user || !matches) throw new UnauthorizedException('Invalid email or password');

    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { accessToken, role: user.role };
  }
}
