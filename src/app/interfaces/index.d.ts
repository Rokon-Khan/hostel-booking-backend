import { IAuthUser } from "./common";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: IAuthUser;
      file?: Express.Multer.File;
    }
  }
}
