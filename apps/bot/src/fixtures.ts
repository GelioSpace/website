import type { BotFullInfo, Chat, User } from 'grammy/types';

/** People and chats the tests tell stories about. */
export const boss: User = { id: 1, is_bot: false, first_name: 'Босс', language_code: 'ru' };
export const deputy: User = { id: 2, is_bot: false, first_name: 'Зам', language_code: 'ru' };
export const anya: User = { id: 8, is_bot: false, first_name: 'Аня', language_code: 'ru' };
export const bob: User = { id: 9, is_bot: false, first_name: 'Bob', language_code: 'ru' };
export const guest: User = { id: 7, is_bot: false, first_name: 'Гость', language_code: 'ru' };

type Group = Chat.SupergroupChat;
export const publicChat: Group = {
  id: -7,
  type: 'supergroup',
  title: 'GelioSpace',
  username: 'hackthesun',
};
export const residentsChat: Group = { id: -100, type: 'supergroup', title: 'Residents' };

/** Who the bot is, as Telegram would tell it. */
export const botInfo: BotFullInfo = {
  id: 99,
  is_bot: true,
  first_name: 'Geliospace',
  username: 'geliospace_test_bot',
  can_join_groups: true,
  can_read_all_group_messages: false,
  supports_guest_queries: false,
  supports_inline_queries: false,
  needs_inline_query_location: false,
  can_connect_to_business: false,
  has_main_web_app: false,
  has_topics_enabled: false,
  allows_users_to_create_topics: false,
  has_topic_sidebar: false,
  can_manage_bots: false,
  supports_join_request_queries: false,
};
