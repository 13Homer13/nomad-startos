import { sdk } from './sdk'
import { storeJson } from './fileModels/store.json'

export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) =>
    sdk.Backups.withMysqlDump({
      imageId: 'mysql',
      dbVolume: 'db',
      datadir: '/var/lib/mysql',
      database: 'nomad',
      user: 'nomad_user',
      password: async () =>
        (await storeJson.read((s) => s.mysqlPassword).once()) ?? '',
      engine: 'mysql',
    })
      .addVolume('main')
      .addVolume('startos'),
)
