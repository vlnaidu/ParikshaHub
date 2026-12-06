
import amqp from 'amqplib';

let connection;
let connecting;

export async function broker() {
  if (connection) return connection;

  if (!connecting) {
    connecting = amqp
      .connect(process.env.RABBITMQ_URL || 'amqp://localhost')
      .then(conn => {
        connection = conn;

        conn.on('error', err => {
          console.error('RabbitMQ connection error:', err.message);
        });

        conn.on('close', () => {
          console.warn('RabbitMQ connection closed. Reconnection required.');

          if (connection === conn) {
            connection = undefined;
          }
        });

        return conn;
      })
      .finally(() => {
        connecting = undefined;
      });
  }

  return connecting;
}

export async function publish(queue, payload) {
  const conn = await broker();
  const ch = await conn.createConfirmChannel();

  try {
    await ch.assertQueue(`${queue}.dlq`, { durable: true });

    await ch.assertQueue(queue, {
      durable: true,
      deadLetterExchange: '',
      deadLetterRoutingKey: `${queue}.dlq`
    });

    ch.sendToQueue(
      queue,
      Buffer.from(JSON.stringify({
        messageId: payload.messageId || crypto.randomUUID(),
        version: 1,
        ...payload
      })),
      {
        persistent: true,
        contentType: 'application/json'
      }
    );

    await ch.waitForConfirms();
  } finally {
    await ch.close().catch(() => {});
  }
}

export async function consume(queue, handler) {
  const conn = await broker();
  const ch = await conn.createChannel();

  await ch.assertQueue(`${queue}.dlq`, { durable: true });

  await ch.assertQueue(queue, {
    durable: true,
    deadLetterExchange: '',
    deadLetterRoutingKey: `${queue}.dlq`
  });

  await ch.prefetch(1);

  ch.consume(queue, async msg => {
    if (!msg) return;

    try {
      await handler(JSON.parse(msg.content.toString()));
      ch.ack(msg);
    } catch (e) {
      console.error(`Queue ${queue} failed`, e);
      ch.nack(msg, false, false);
    }
  });

  console.log(`Consuming ${queue}`);
}
