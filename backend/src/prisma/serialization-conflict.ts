import { Prisma } from '../generated/prisma/client.js';

export function isSerializationConflict(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === 'P2034';
  }
  // The pg adapter can reject COMMIT directly, outside Prisma's query mapping.
  if (!(error instanceof Error) || error.name !== 'DriverAdapterError')
    return false;
  const { cause } = error;
  return (
    typeof cause === 'object' &&
    cause !== null &&
    (('kind' in cause && cause.kind === 'TransactionWriteConflict') ||
      ('originalCode' in cause && cause.originalCode === '40001'))
  );
}
