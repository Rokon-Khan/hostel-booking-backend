import { fileUploader } from "../helpers/fileUploader";

const uploadSingle = (fieldName: string) =>
  fileUploader.upload.single(fieldName);

const uploadAvatar = fileUploader.upload.single("avatar");

export { uploadAvatar, uploadSingle };
