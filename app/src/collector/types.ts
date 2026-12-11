/** The slice of chrome.history we use — injectable so the collector is testable without Chrome. */
export interface HistoryLike {
  search(q: { text: string; startTime: number; endTime?: number; maxResults: number }): Promise<{ url?: string; title?: string }[]>;
  getVisits(d: { url: string }): Promise<
    { visitId: string; visitTime?: number; transition: string; isLocal?: boolean }[]
  >;
}
