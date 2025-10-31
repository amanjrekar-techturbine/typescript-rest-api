import { Request } from "express"
import { AccessTokenPayloadType } from "./auth"

interface CustomRequest extends Request{
    user? : AccessTokenPayloadType
}
export {
    CustomRequest
}