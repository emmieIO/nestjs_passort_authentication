import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from './schema/user.schema';
import { Model, QueryFilter, UpdateQuery } from 'mongoose';
import { CreateUserDTO } from './schema/dto/create-user.dto';
import { hash } from 'bcryptjs';


@Injectable()
export class UsersService {

    constructor(@InjectModel(User.name) private readonly userModel: Model<User>,){}

    async create(creatUserRequest: CreateUserDTO){
        await new this.userModel({
            ...creatUserRequest,
            password: await hash(creatUserRequest.password, 10)
        }).save()
    }

    async getUser(query: QueryFilter<User>){
        const user = await this.userModel.findOne(query).lean().exec();
        if(!user){
            throw new NotFoundException('user not found.')
        }
        return user
    }

    async getUsers(){
        return await this.userModel.find({});
    }

    async updateUser(query: QueryFilter<User>, data: UpdateQuery<User>){
        return await this.userModel.findOneAndUpdate(query, data)
    }
}
