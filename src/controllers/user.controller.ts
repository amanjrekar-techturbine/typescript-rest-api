import pool from "../config/postgres.js";
import ApiResponse from "../utils/apiResponse.js";
import ApiError from "../utils/apiError.js";
import {
    CreateUserDto,
    LoginDto,
    Roles
} from "../types/user.js"
import {
    generateHashPassword,
    comparePassword,
    createSession,
    generateAccessToken,
    generateRefreshToken,
    clearUserSession,
    refreshingToken
} from "../services/auth.service.js";
import { Request, Response, NextFunction } from "express";
import { CustomRequest } from "../types/express.d.js";

let getAll = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {

        if (!req.user) {
            throw new ApiError(401, "Please Login!");
        }

        let query = "SELECT * FROM users";

        let users = await pool.query(query);

        let response = new ApiResponse(200, users.rows);

        return res.status(200).json(response);

    } catch (error) {
        next(error)
    }


}

let getById = async (req: CustomRequest, res: Response, next: NextFunction) => {

    try {

        if (!req.user) {
            throw new ApiError(401, "Please Login!");
        }

        let id = req.params.id;

        let query = "SELECT * FROM users WHERE id=$1";


        let user = await pool.query(query, [id]);

        if (user.rowCount == 0) {
            throw new ApiError(404, "User Not Found!");
        }

        let response = new ApiResponse(200, user.rows);

        return res.status(200).json(response)
    } catch (error) {
        next(error);
    }

}

let create = async (req: CustomRequest, res: Response, next: NextFunction) => {

    try {

        if (!req.user) {
            throw new ApiError(401, "Please Login!");
        }

        let userRoles: Roles[] = ["ADMIN", "MANAGER", "USER"];

        let { name, age, email, password, role } = req.body as CreateUserDto;


        if (!name || !age || !email || !password || !role) {
            throw new ApiError(400, "All fields are required");
        }

        if (!userRoles.includes(role.toUpperCase() as Roles)) {
            throw new ApiError(400, "Role Invalid!");
        }

        // Manager cannot add admin
        if(req.user.role == "MANAGER" && role.toUpperCase() == "ADMIN"){
            throw new ApiError(403, "You do not have permission to create admin!");
        }

        let hashedPassword = await generateHashPassword(password);


        let query = "INSERT INTO users(name, age, email, password, role) VALUES($1, $2, $3, $4, $5) RETURNING *";

        let user = await pool.query(query, [name, age, email, hashedPassword, role.toUpperCase()]);

        if (user.rowCount == 0) {
            throw new ApiError(500, "User Not Created!");
        }

        let response = new ApiResponse(201, user.rows[0]);

        return res.status(201).json(response)
    } catch (error) {
        next(error);
    }
}

let updateById = async (req: CustomRequest, res: Response, next: NextFunction) => {

    try {

        if (!req.user) {
            throw new ApiError(401, "Please Login!");
        }

        let userRoles: Roles[] = ["ADMIN", "MANAGER", "USER"];

        let id = req.params.id;

        let { name, age, email, password, role } = req.body as CreateUserDto;

        if (role && !(userRoles.includes(role.toUpperCase() as Roles))) {
            throw new ApiError(400, "Role Invalid!");
        }

        // Manager cannot update anyone to admin
        if((req.user.role == "MANAGER" && String(role).toUpperCase() == "ADMIN")){
            throw new ApiError(403, "You do not have permission to update admin!");
        }

        let fields = [];
        let values = [];
        let index = 1;

        if (name) {
            fields.push(`name=$${index++}`);
            values.push(name);
        }

        if (age) {
            fields.push(`age=$${index++}`);
            values.push(age);
        }

        if (email) {
            fields.push(`email=$${index++}`);
            values.push(email);
        }

        if (password) {
            fields.push(`password=$${index++}`);
            values.push(password);
        }

        if (role) {
            fields.push(`role=$${index++}`);
            values.push(role);
        }

        if(!fields.length){
            throw new ApiError(400, "Please pass atleast one field!");
        }

        // For updated_at
        fields.push(`updated_at=$${index++}`);
        values.push(new Date());

        values.push(id);

        //Manager cannot update admin 
        let select_query = "SELECT * FROM users WHERE id=$1 LIMIT 1";
        let existing_user = await pool.query(select_query, [id]);

        if (existing_user.rowCount == 0) {
            throw new ApiError(404, "User Not Found!");
        }

        if(req.user.role == "MANAGER" && existing_user.rows[0].role == "ADMIN"){
            throw new ApiError(403, "You do not have permission to update admin!");
        }

        // Update
        let query = `UPDATE users SET ${fields.join(", ")} WHERE id=$${index} RETURNING *`;

        let user = await pool.query(query, values);

        // if (user.rowCount == 0) {
        //     throw new ApiError(404, "User Not Found!");
        // }

        let response = new ApiResponse(200, user.rows[0]);

        return res.status(200).json(response)
    } catch (error) {
        next(error);
    }


}

let deleteById = async (req: CustomRequest, res: Response, next: NextFunction) => {

    try {

        if (!req.user) {
            throw new ApiError(401, "Please Login!");
        }

        let id = req.params.id;

        let query = "DELETE FROM users WHERE id=$1 RETURNING *";

        let user = await pool.query(query, [id]);

        if (user.rowCount == 0) {
            throw new ApiError(404, "User Not Found!");
        }

        let response = new ApiResponse(200, user.rows[0]);

        return res.status(200).json(response)
    } catch (error) {
        next(error);
    }
}

let login = async (req: Request, res: Response, next: NextFunction) => {

    let { email, password } = req.body as LoginDto;

    try {

        if (!email || !password) {
            throw new ApiError(400, "Email & Password are required!");
        }

        let query = "SELECT * FROM users WHERE email=$1 LIMIT 1";



        let userInfo = await pool.query(query, [email]);

        if (!userInfo.rowCount) {
            throw new ApiError(401, "Email Invalid!");
        }

        let user = userInfo.rows[0];

        let isPasswordValid = await comparePassword(password, user.password);

        if (!isPasswordValid) {
            throw new ApiError(401, "Password Invalid!");
        }

        let sessionId = await createSession(user.id, {
            ip: req.ip,
            user_agent: req.headers["user-agent"]
        })

        let accessToken = generateAccessToken({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            sessionId
        })

        let refreshToken = generateRefreshToken({
            sessionId
        })

        return res.status(200).json({ accessToken, refreshToken });

    } catch (error) {
        next(error);
    }
}

let logout = async (req: CustomRequest, res: Response, next: NextFunction) => {

    try {

        if (!req.user) {
            throw new ApiError(401, "Please Login!");
        }

        let userId = req.user.id;

        await clearUserSession(userId);

        return res.status(200).json({message : "Logged Out Successfully!"});

    } catch (error) {
        next(error);
    }

}

let refreshAccessToken = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {

        let refreshToken = req.body.refreshToken;

        if(!refreshToken){
            throw new ApiError(400, "Refresh Token is required!");
        }

        let {newAccessToken, newRefreshToken} = await refreshingToken(refreshToken);

        return res.status(200).json({accessToken : newAccessToken, refreshToken : newRefreshToken});
        
    } catch (error) {
        next(error)
    }
}

export {
    getAll,
    getById,
    create,
    updateById,
    deleteById,
    login,
    logout,
    refreshAccessToken
}