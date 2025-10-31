import { Response, NextFunction } from "express";
import { CustomRequest } from "../types/express.d.js";
import ApiError from "../utils/apiError.js";

let errorHandler = (error: any, _req: CustomRequest, res: Response, _next: NextFunction) => {

    if (error instanceof ApiError) {
        return res.status(error.statusCode).json(error.toJSON());
    }

    if(error.code && error.code == 23505){
        return res.status(500).json(new ApiError(400, "Email Already Exists"));
    }
    
    return res.status(500).json(new ApiError(500, error.message));
};

export {
    errorHandler
}