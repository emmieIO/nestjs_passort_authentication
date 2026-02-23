import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CreateUserDTO } from './schema/dto/create-user.dto';
import { UsersService } from './users.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth-guard';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { User } from './schema/user.schema';

@Controller('users')
export class UsersController {
    constructor(private readonly userService: UsersService){}

    @Post()
    async createUser(@Body() request: CreateUserDTO){
        await this.userService.create(request);
    }

    @Get()
    @UseGuards(JwtAuthGuard)
    async getUsers(
        @CurrentUser() user : User
    ){
        return this.userService.getUsers()
    }
}
