// One login attempt after another with proof that the application recorded it (docs/test-cases/TK-01-limit-pokusu.md, "Nový pokus se
// pozná podle nového `id`, ne podle počtu řádků"): the application deletes rows older than 15 minutes before every attempt, so the
// number of rows does not always grow by one. The test remembers the ids of the rows of the address before the sending and expects
// exactly one new id after the answer. That also confirms that the application saw the address the test sent.
import { expect } from './fixtures';
import { randomPassword } from './owner';
import type { LoginAttempts } from './tk01-attempts';
import type { LoginCopies, LoginReply } from './tk01-login';

export class AttemptSender {
  constructor(
    private readonly copies: LoginCopies,
    private readonly attempts: LoginAttempts,
  ) {}

  // Sends one attempt and returns its answer; the next attempt starts only after this answer.
  async send(address: string, password: string): Promise<LoginReply> {
    const known = await this.attempts.knownIds([address]);
    const reply = await this.copies.send({ address, password });
    const added = await this.attempts.newIds([address], known);
    expect(added, `the application recorded one new attempt of ${address}`).toHaveLength(1);
    if (reply.cookieValue !== undefined) this.attempts.track(reply.cookieValue);
    return reply;
  }

  // The same attempts one after another with the same password; returns the kinds of the answers.
  async sendMany(address: string, passwords: string[]): Promise<LoginReply[]> {
    const replies: LoginReply[] = [];
    for (const password of passwords) replies.push(await this.send(address, password));
    return replies;
  }
}

// Wrong passwords of 20 random characters, each different.
export const wrongPasswords = (count: number): string[] => Array.from({ length: count }, () => randomPassword(20));

export const kindsOf =(replies: LoginReply[]): string[] => replies.map((reply) => reply.kind);
