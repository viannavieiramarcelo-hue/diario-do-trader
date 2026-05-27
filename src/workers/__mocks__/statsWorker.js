/** Mock Jest — worker desabilitado nos testes (caminho síncrono). */

export default class StatsWorkerMock {
  postMessage() {}

  terminate() {}
}
