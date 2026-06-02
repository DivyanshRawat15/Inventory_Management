import multer from "multer";

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, "uploads/");
  },
  filename: function (_req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const imageFileFilter = (_req, file, cb) => {
  if (file.mimetype?.startsWith("image/")) {
    cb(null, true);
    return;
  }

  cb(new Error("Only image files are allowed"));
};

const csvFileFilter = (_req, file, cb) => {
  const isCsvMime =
    file.mimetype === "text/csv" ||
    file.mimetype === "application/csv" ||
    file.mimetype === "application/vnd.ms-excel" ||
    file.mimetype === "text/plain";
  const isCsvExtension = file.originalname?.toLowerCase().endsWith(".csv");

  if (isCsvMime || isCsvExtension) {
    cb(null, true);
    return;
  }

  cb(new Error("Only CSV files are allowed"));
};

const uploadConfig = {
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: imageFileFilter,
};

const csvUploadConfig = {
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: csvFileFilter,
};

const upload = multer(uploadConfig);
export const uploadImage = multer(uploadConfig);
export const uploadCsv = multer(csvUploadConfig);

export default upload;
