import { GrammyError, type Api } from 'grammy';
import type { ChatAdministratorRights, InlineKeyboardMarkup } from 'grammy/types';

/** Writes to a person in private. False if they have never opened the bot or have blocked it. */
export async function tell(
  api: Api,
  userId: number,
  text: string,
  keyboard?: InlineKeyboardMarkup,
): Promise<boolean> {
  try {
    await api.sendMessage(userId, text, keyboard === undefined ? {} : { reply_markup: keyboard });
    return true;
  } catch (error) {
    if (error instanceof GrammyError && isUnreachable(error)) return false;
    throw error;
  }
}

export function isUnreachable({ error_code: code, description }: GrammyError): boolean {
  return code === 403 || /chat not found/i.test(description);
}

type Right = 'can_pin_messages' | 'can_invite_users' | 'can_restrict_members';

/** Which of the rights the bot still lacks in a chat. */
export async function missingRights<R extends Right>(
  api: Api,
  chatId: number,
  botId: number,
  rights: readonly R[],
): Promise<R[]> {
  const me = await api.getChatMember(chatId, botId);
  if (me.status !== 'administrator') return [...rights];
  const granted: Partial<ChatAdministratorRights> = me;
  return rights.filter((right) => granted[right] !== true);
}

export async function isInChat(api: Api, chatId: number, userId: number): Promise<boolean> {
  try {
    const member = await api.getChatMember(chatId, userId);
    if (member.status === 'restricted') return member.is_member;
    return ['creator', 'administrator', 'member'].includes(member.status);
  } catch (error) {
    // Telegram answers with an error about people who have never been in the chat.
    if (
      error instanceof GrammyError &&
      /member not found|user not found|PARTICIPANT_ID_INVALID/i.test(error.description)
    ) {
      return false;
    }
    throw error;
  }
}
