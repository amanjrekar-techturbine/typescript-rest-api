import { Response, NextFunction } from "express";
import { CustomRequest } from "../types/express.d.js";
import { AccessTokenPayloadType, RefreshTokenPayloadType } from "../types/auth.js";
import ApiError from "../utils/apiError.js";
import {
    checkAccessTokenValidation,
    checkSessionExistance
} from "../services/auth.service.js";


let authenticateUser = async (req: CustomRequest, res: Response, next: NextFunction) => {

    try {
        let authorizationHeader = req.headers["authorization"];

        if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
            return next();
        }

        let token = authorizationHeader.slice(7);

        let decodedToken = checkAccessTokenValidation(token) as AccessTokenPayloadType;


        if(!decodedToken.id){
            return next();
        }

        let isSessionExists = await checkSessionExistance(decodedToken.sessionId);

        if (!isSessionExists) {
            return next();
        }

        req.user = decodedToken;
        return next();

    } catch (error) {
        next(error);
    }

}

let authorizeUser = (roles: string[] = []) => {

    return (req: CustomRequest, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                throw new ApiError(401, "Please Login!");
            }

            if (!roles.includes(req.user.role)) {
                throw new ApiError(403, "You do not have permission to access this resource.");
            }

            return next();

        } catch (error) {
            next(error)
        }
    }
}

export {
    authenticateUser,
    authorizeUser
}