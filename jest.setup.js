// Mock import.meta para Jest
global.import = global.import || {}
global.import.meta = global.import.meta || {}
global.import.meta.env = global.import.meta.env || { DEV: false }
