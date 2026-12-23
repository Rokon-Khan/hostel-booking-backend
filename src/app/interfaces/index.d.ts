import { IRequestUser } from "./requestUser.interface";

declare global {
  namespace Express {
    interface Request {
      user: IRequestUser;
      file?: Express.Multer.File;
    }
  }
}
