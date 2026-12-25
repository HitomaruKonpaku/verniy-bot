import axios from 'axios'

/**
 * Default timeout of all axios requests (ms).
 * Requests run through Bottleneck limiters; one hung socket would block them forever.
 * @type {number}
 */
export const HTTP_TIMEOUT = 15_000

axios.defaults.timeout = HTTP_TIMEOUT
