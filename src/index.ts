import dotenv from "dotenv";
dotenv.config();
import express from "express";
import userRoute from "./routes/user.route.js";

let app = express();

app.use(express.json());

app.use("/api/users", userRoute);

app.listen(process.env.SERVER_PORT, ()=>{
    console.log("Server Started!!!");
})