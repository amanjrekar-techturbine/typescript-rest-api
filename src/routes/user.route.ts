import express from "express";
import { authenticateUser, authorizeUser } from "../middlewares/auth.middleware.js";
import { errorHandler } from "../middlewares/errorHandler.middleware.js";
import {
    getAll,
    getById,
    create,
    updateById,
    deleteById,
    login,
    logout,
    refreshAccessToken
} from "../controllers/user.controller.js";

let router = express.Router();

router
    .post("/refresh-token", refreshAccessToken);

router
    .post("/login", login);

router
    .use(authenticateUser);

router
    .post("/logout", logout);

router
    .route("/")
    .get(getAll)
    .post(authorizeUser(["ADMIN", "MANAGER"]), create)

router
    .route("/:id")
    .get(getById)
    .patch(authorizeUser(["ADMIN", "MANAGER"]), updateById)
    .delete(authorizeUser(["ADMIN"]), deleteById)

router
    .use(errorHandler)

export default router;