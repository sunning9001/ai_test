export type UploadFn = (url: string, filePath: string) => Promise<{ urls: string[] }>;

export function createUploadService(uploadFn: UploadFn) {
  return {
    async uploadImage(filePath: string): Promise<string> {
      const res = await uploadFn('/api/upload/member', filePath);
      return res.urls[0];
    },
  };
}
