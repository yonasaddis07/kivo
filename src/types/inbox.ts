export type InboxLanguage = 'en-US' | 'am-ET';

export interface InboxItem {
  id: string;
  text: string;
  source: 'typed' | 'voice';
  language?: InboxLanguage;
  createdAt: number;
  updatedAt: number;
}
