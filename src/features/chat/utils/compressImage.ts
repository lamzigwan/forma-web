const maxImageDimension = 1024;
const jpegQuality = 0.8;

export const compressImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      try {
        const sourceWidth = image.naturalWidth;
        const sourceHeight = image.naturalHeight;
        if (sourceWidth <= 0 || sourceHeight <= 0) {
          reject(new Error("图片尺寸无效"));
          return;
        }

        const scale = Math.min(1, maxImageDimension / Math.max(sourceWidth, sourceHeight));
        const width = Math.max(1, Math.round(sourceWidth * scale));
        const height = Math.max(1, Math.round(sourceHeight * scale));
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("无法初始化画布"));
          return;
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", jpegQuality));
      } catch (error) {
        reject(error);
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        URL.revokeObjectURL(objectUrl);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("无法读取图片"));
    };

    image.src = objectUrl;
  });
