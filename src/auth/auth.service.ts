import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcryptjs';
import { User } from 'src/users/schema/user.schema';
import { UsersService } from 'src/users/users.service';
import { TokenPayload } from './types/auth.type';
import type { Response } from 'express';
import { hash } from 'bcryptjs';

@Injectable()
export class AuthService {
    constructor(
        private readonly userService: UsersService,
        private readonly configService: ConfigService,
        private readonly jwtService: JwtService
    ) { }

    async login(user: User, response: Response) {
        const ttlAccessMinutes = parseInt(this.configService.getOrThrow('JWT_TTL'), 10);
        const ttlRefreshMinutes = parseInt(this.configService.getOrThrow('JWT_REFRESH_TOKEN_TTL'), 10);

        // Calculate Expiration Dates (Standard UTC)
        const accessExpiry = new Date(Date.now() + ttlAccessMinutes * 60000);
        const refreshExpiry = new Date(Date.now() + ttlRefreshMinutes * 60000);

        const tokenPayload: TokenPayload = {
            userId: user._id.toHexString()
        }



        const accessToken = this.jwtService.sign(tokenPayload, {
            secret: this.configService.getOrThrow('JWT_ACCESS_TOKEN_SECRET'),
            expiresIn: `${ttlAccessMinutes}m`
        });

        const refreshToken = this.jwtService.sign(tokenPayload, {
            secret: this.configService.getOrThrow('JWT_REFRESH_TOKEN_SECRET'),
            expiresIn: `${ttlRefreshMinutes}m`
        })

        await this.userService.updateUser({ _id: user._id }, { $set: { refreshToken: await hash(refreshToken, 10) } })

        // 4. Set Cookies with independent lifespans
        const isProd = this.configService.get('NODE_ENV') === 'production';

        response.cookie('Authentication', accessToken, {
            httpOnly: true,
            secure: isProd,
            expires: accessExpiry,
            sameSite: 'lax',
            path: '/'
        })

        response.cookie('Refresh', refreshToken, {
            httpOnly: true,
            secure: isProd,
            expires: refreshExpiry,
            sameSite: 'lax',
            // path: '/auth/refresh'
        })
    }

    async verifyUser(email: string, password: string) {
        try {
            const user = await this.userService.getUser({ email })
            const authenticated = await compare(password, user.password)

            if (!authenticated) {
                throw new UnauthorizedException()
            }
            return user

        } catch (error) {
            throw new UnauthorizedException('Credentials are not valid');

        }
    }

    async verifyUserRefreshToken(refreshToken: string, userId: string) {
        try {
            const user = await this.userService.getUser({ _id: userId });
            const authenticated = await compare(refreshToken, (user.refreshToken || ""))
            if(!authenticated){
                throw new UnauthorizedException()
            }
            return user
        } catch (error) {
            throw new UnauthorizedException('Refresh Token is invalid.')
        }
    }
}
