class ApiError extends Error {
    success: boolean
    statusCode: number;

    constructor(
        statusCode: number,
        message: string
    ) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.statusCode = statusCode;
        this.success = false;
    }

    toJSON() {
        return {
            success: this.success,
            statusCode: this.statusCode,
            message: this.message,
        };
    }
}

export default ApiError;