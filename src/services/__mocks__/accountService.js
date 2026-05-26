export async function deleteMyAccount() {
  return { success: true, data: { deleted: true } }
}

export const accountService = {
  deleteMyAccount
}
