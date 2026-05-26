/** Mock Jest — export JSON web sem download real. */

export const exportWebBackupJson = jest.fn().mockResolvedValue({
  success: true,
  filename: 'diario-do-trader-backup-mock.json',
  path: 'diario-do-trader-backup-mock.json',
  tradeCount: 0
})
