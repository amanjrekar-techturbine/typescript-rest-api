import dotenv from "dotenv";
dotenv.config();
import { Pool, PoolClient } from 'pg';

let pool = new Pool({
    host : process.env.DB_HOST,
    user : process.env.DB_USER,
    password : process.env.DB_PASSWORD,
    port : Number(process.env.DB_PORT),
    database : process.env.DB_NAME
})

pool
    .connect()
    .then((client : PoolClient)=>{
        console.log("Postgres connection established!!");
    })
    .catch((error : unknown)=>{
        if(error instanceof Error){
            console.log(error.message);
        }else{
            console.log("Unknown Error : " + error);
        }
    });

export default pool;