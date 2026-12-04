import net from "net";

const FIRST_RESPONSE_TIMEOUT_MS = 5_000;
const MAX_ATTEMPTS = 5;

interface ProxiedConnection {
  client: net.Socket,
  server: net.Socket | null,
  established: boolean,
  sentBeforeEstablished: Buffer[],
  attempts: number,
}

export interface ConnectionProxy {
  port: number,
  serverPort: number,
  listener: net.Server,
  clients: Set<net.Socket>,
  waiting: ProxiedConnection[],
  establishing: boolean,
}

function ignoreSocketError() {
}

function establishNext(proxy: ConnectionProxy) {
  if (proxy.establishing) {
    return;
  }
  const connection = proxy.waiting.shift();
  if (!connection) {
    return;
  }
  proxy.establishing = true;
  connectToServer(proxy, connection);
}

function finishEstablishing(proxy: ConnectionProxy) {
  proxy.establishing = false;
  establishNext(proxy);
}

function connectToServer(proxy: ConnectionProxy, connection: ProxiedConnection) {
  if (connection.client.destroyed) {
    finishEstablishing(proxy);
    return;
  }
  if (connection.attempts >= MAX_ATTEMPTS) {
    // eslint-disable-next-line no-console
    console.error(`minipg didn't answer a new connection in ${MAX_ATTEMPTS} attempts; closing it`);
    connection.client.destroy();
    finishEstablishing(proxy);
    return;
  }
  if (connection.attempts > 0) {
    // eslint-disable-next-line no-console
    console.warn(`minipg didn't answer a new connection; trying again (attempt ${connection.attempts + 1} of ${MAX_ATTEMPTS})`);
  }
  connection.attempts++;
  const server = net.connect(proxy.serverPort, "127.0.0.1");
  connection.server = server;
  for (const chunk of connection.sentBeforeEstablished) {
    server.write(chunk);
  }
  const responseTimeout = setTimeout(() => server.destroy(), FIRST_RESPONSE_TIMEOUT_MS);

  server.on("data", (chunk) => {
    if (!connection.established) {
      connection.established = true;
      connection.sentBeforeEstablished = [];
      clearTimeout(responseTimeout);
      finishEstablishing(proxy);
    }
    connection.client.write(chunk);
  });
  server.on("end", () => {
    if (connection.established) {
      connection.client.end();
    }
  });
  server.on("error", ignoreSocketError);
  server.on("close", () => {
    clearTimeout(responseTimeout);
    if (connection.established) {
      connection.client.destroy();
    } else {
      connectToServer(proxy, connection);
    }
  });
}

function acceptClient(proxy: ConnectionProxy, client: net.Socket) {
  const connection: ProxiedConnection = { client, server: null, established: false, sentBeforeEstablished: [], attempts: 0 };
  proxy.clients.add(client);

  client.on("data", (chunk) => {
    if (!connection.established) {
      connection.sentBeforeEstablished.push(chunk);
    }
    connection.server?.write(chunk);
  });
  client.on("end", () => connection.server?.end());
  client.on("error", ignoreSocketError);
  client.on("close", () => {
    proxy.clients.delete(client);
    connection.server?.destroy();
  });

  proxy.waiting.push(connection);
  establishNext(proxy);
}

/**
 * minipg 0.4's listening socket has a backlog of five, so when more than about six connections are opened at the
 * same moment, some are lost: reset on macOS, and on Linux left waiting forever for a server that never saw them.
 * hyper9 fixed this in its commit 90320d4, which minipg 0.4 doesn't include; this can go once a release does.
 *
 * Until then, tests connect through this proxy, which opens connections to the server one at a time. A
 * connection counts as open once the server has sent something, which a Postgres server does only in reply to
 * the client's startup message. If nothing comes back, the proxy tries again with a new connection and replays
 * what the client sent.
 */
export async function startConnectionProxy(serverPort: number): Promise<ConnectionProxy> {
  const listener = net.createServer();
  await new Promise<void>((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const address = listener.address();
  if (!address || typeof address === "string") {
    throw new Error("The connection proxy isn't listening on a TCP port");
  }
  const proxy: ConnectionProxy = {
    port: address.port,
    serverPort,
    listener,
    clients: new Set(),
    waiting: [],
    establishing: false,
  };
  listener.on("connection", (client) => acceptClient(proxy, client));
  return proxy;
}

export async function stopConnectionProxy(proxy: ConnectionProxy): Promise<void> {
  for (const client of proxy.clients) {
    client.destroy();
  }
  await new Promise<void>((resolve) => proxy.listener.close(() => resolve()));
}
