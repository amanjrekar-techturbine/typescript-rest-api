type CreateUserDto = {
  name: string;
  age: number;
  email: string;
  password: string;
  role: Roles;
};

type LoginDto = {
  email: string;
  password: string;
};

type Roles = 'ADMIN' | 'MANAGER' | 'USER';

export {
    CreateUserDto,
    LoginDto,
    Roles
}