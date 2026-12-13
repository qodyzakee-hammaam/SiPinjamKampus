"use server";
import { revalidatePath } from "next/cache";
import { requireApiRole } from "@/lib/auth/session";
import { recordHandover } from "@/server/services/handover-service";
import { toServiceErrorShape, type ActionResult } from "@/server/services/errors";

export async function handoverAction(input:unknown):Promise<ActionResult<string>> {
  try {
    const actor = await requireApiRole("OFFICER","ADMIN");
    const id = await recordHandover(actor.id,input);
    for(const path of ["/dashboard","/petugas","/peminjaman-saya","/katalog","/barang"]) revalidatePath(path,"layout");
    return {ok:true,data:id};
  } catch(error) {
    return {ok:false,error:toServiceErrorShape(error)};
  }
}
