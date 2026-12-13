import { handlePrivateUpload } from "@/lib/storage/private-upload";

export function POST(request: Request) {
  return handlePrivateUpload(request, "loan-document");
}
