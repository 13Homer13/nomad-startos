import { utils } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

export const generateSecrets = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().const(effects)

  const patch: {
    appKey?: string
    mysqlRootPassword?: string
    mysqlPassword?: string
  } = {}

  if (!store?.appKey) {
    patch.appKey = utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 64 })
  }
  if (!store?.mysqlRootPassword) {
    patch.mysqlRootPassword = utils.getDefaultString({
      charset: 'a-z,A-Z,0-9',
      len: 32,
    })
  }
  if (!store?.mysqlPassword) {
    patch.mysqlPassword = utils.getDefaultString({
      charset: 'a-z,A-Z,0-9',
      len: 32,
    })
  }

  if (Object.keys(patch).length > 0) {
    await storeJson.merge(effects, patch)
  }
})
