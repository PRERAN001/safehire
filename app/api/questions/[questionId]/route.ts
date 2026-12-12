import { NextResponse } from "next/server";
import { currentAccount } from "@/server/account-session";
import { isAllowedOrigin } from "@/server/auth";
import { deleteCustomQuestion } from "@/server/db";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ questionId: string }> },
) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  const account = await currentAccount();
  if (!account) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  if (account.role !== "interviewer") {
    return NextResponse.json({ error: "Only interviewers can delete questions." }, { status: 403 });
  }
  const { questionId } = await context.params;
  const deleted = await deleteCustomQuestion(questionId, account.id);
  if (!deleted) {
    return NextResponse.json({ error: "Custom question not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
