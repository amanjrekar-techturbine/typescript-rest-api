import dotenv from "dotenv";
dotenv.config();
import bcrypt from "bcrypt";
import pool from "../config/postgres.js";
import jwt from "jsonwebtoken";
import ApiError from "../utils/apiError.js";
import { AccessTokenPayloadType, RefreshTokenPayloadType } from "../types/auth.js";


let generateHashPassword = async (password: string) => {
    return await bcrypt.hash(password, 10);
}

let comparePassword = async (password: string, hashPassword: string) => {
    return await bcrypt.compare(password, hashPassword);
}

let createSession = async (userId: number, requestInfo: { user_agent: string, ip: string }) => {

    let query = "INSERT INTO sessions(user_id, user_agent, ip) VALUES($1, $2, $3) RETURNING *";

    try {
        let session = await pool.query(query, [userId, requestInfo.user_agent, requestInfo.ip]);

        if (!session.rowCount) {
            throw new ApiError(500, "User Not Created!");
        }

        return session.rows[0].id;

    } catch (error) {
        throw error;
    }
}

let generateAccessToken = (payload: AccessTokenPayloadType) => {

    return jwt.sign(payload, process.env.SECRET_KEY, { expiresIn: "15m" });
}

let generateRefreshToken = (payload: { sessionId: number }) => {

    return jwt.sign(payload, process.env.SECRET_KEY, { expiresIn: "21d" });
}

let verifyJwt = (token : string) => {
    return jwt.verify(token, process.env.SECRET_KEY);
}

let checkAccessTokenValidation = (token: string): AccessTokenPayloadType => {

    try {
        let decodedToken = verifyJwt(token);
        return decodedToken as AccessTokenPayloadType;
    } catch (error) {
        throw new ApiError(401, "Please Login");
    }


}

let checkSessionExistance = async (sessionId: number) => {

    let query = "SELECT * FROM sessions WHERE id=$1";

    try {
        let session = await pool.query(query, [sessionId]);

        if (!session.rowCount) {
            return false;
        }

        return true;

    } catch (error) {
        throw error;
    }
}

let clearUserSession = async (userId: number) => {

    try {
        
        let query = "DELETE FROM sessions WHERE user_id=$1";


        let user = await pool.query(query, [userId]);

        if (!user.rowCount) {
            throw new ApiError(404, "Session Not Found!");
        }

        return true;

    } catch (error) {
        throw error;
    }

}

let getSessionById = async (sessionId : number) => {

    try {

        let query = "SELECT * FROM sessions WHERE id=$1 LIMIT 1";

        let sessionInfo = await pool.query(query, [sessionId]);

        if (!sessionInfo.rowCount) {
            throw new ApiError(400, "Session Expired!");
        }

        return sessionInfo.rows[0];

    } catch (error) {
        throw error;
    }

}

let getUserById = async (userId : number) => {

    try {

        let query = "SELECT * FROM users WHERE id=$1 LIMIT 1";

        let userInfo = await pool.query(query, [userId]);

        if (!userInfo.rowCount) {
            throw new ApiError(500, "User Invalid In Session!");
        }

        return userInfo.rows[0];

    } catch (error) {
        throw error;
    }

}

let refreshingToken = async (refreshToken: string) => {
    try {
        let decodedToken : RefreshTokenPayloadType = verifyJwt(refreshToken) as RefreshTokenPayloadType;

        let session = await getSessionById(decodedToken.sessionId);

        let user = await getUserById(session.user_id);

        let userInfo = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            sessionId : session.id
        }

        // Create Access Token
        let newAccessToken = generateAccessToken(userInfo)

        // Create Refresh Token
        let newRefreshToken = generateRefreshToken({ sessionId : session.id });

        return {
            newAccessToken,
            newRefreshToken
        }

    } catch (error) {

        if(error.name == "JsonWebTokenError") throw new ApiError(401, "Invalid Token");
        throw error;
    }
}





export {
    generateHashPassword,
    comparePassword,
    createSession,
    generateAccessToken,
    generateRefreshToken,
    checkAccessTokenValidation,
    checkSessionExistance,
    clearUserSession,
    refreshingToken
}