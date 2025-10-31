class ApiResponse{

    success : boolean;
    statusCode : number
    data : object | object[]

    constructor(
        statusCode : number,
        data : object | object[]
    ){
        this.success = true;
        this.statusCode = statusCode;
        this.data = data;
    }
}

export default ApiResponse;