import { COLLAPSED_CONVERSATION_COUNT, getSidebarConversationRows } from "@/components/sunshineDashboard/supermod/sidebarConversations";
import { parseStoredPanelOpen } from "@/components/sunshineDashboard/supermod/ModerationPanelDivider";

const conversations = ["a", "b", "c", "d"].map(_id => ({ conversation: { _id } }));
const ids = (rows: typeof conversations) => rows.map(({ conversation }) => conversation._id);

describe("Supermod sidebar conversations", () => {
  describe("outside the inbox view", () => {
    it("previews the latest few while collapsed", () => {
      const { listed, visible, hiddenCount } = getSidebarConversationRows({ conversations, expanded: false, inboxViewConversationId: undefined });
      expect(ids(listed)).toEqual(["a", "b", "c", "d"]);
      expect(ids(visible)).toEqual(["a", "b"]);
      expect(visible).toHaveLength(COLLAPSED_CONVERSATION_COUNT);
      expect(hiddenCount).toBe(2);
    });

    it("shows every conversation once expanded", () => {
      const { visible, hiddenCount } = getSidebarConversationRows({ conversations, expanded: true, inboxViewConversationId: undefined });
      expect(ids(visible)).toEqual(["a", "b", "c", "d"]);
      expect(hiddenCount).toBe(0);
    });
  });

  describe("in the inbox view", () => {
    it("keeps the other conversations behind the toggle while collapsed", () => {
      const { listed, visible, hiddenCount } = getSidebarConversationRows({ conversations, expanded: false, inboxViewConversationId: "b" });
      expect(ids(listed)).toEqual(["a", "c", "d"]);
      expect(visible).toEqual([]);
      expect(hiddenCount).toBe(3);
    });

    it("lists the others, without the open thread, once expanded", () => {
      const { visible, hiddenCount } = getSidebarConversationRows({ conversations, expanded: true, inboxViewConversationId: "b" });
      expect(ids(visible)).toEqual(["a", "c", "d"]);
      expect(hiddenCount).toBe(0);
    });

    it("lists nothing when the open thread is the user's only conversation", () => {
      const { listed, visible } = getSidebarConversationRows({ conversations: conversations.slice(0, 1), expanded: true, inboxViewConversationId: "a" });
      expect(listed).toEqual([]);
      expect(visible).toEqual([]);
    });
  });
});

describe("Supermod panel open state", () => {
  it("uses the default until a choice has been stored", () => {
    expect(parseStoredPanelOpen(null, false)).toBe(false);
    expect(parseStoredPanelOpen(null, true)).toBe(true);
  });

  it("restores a stored choice over the default", () => {
    expect(parseStoredPanelOpen("true", false)).toBe(true);
    expect(parseStoredPanelOpen("false", true)).toBe(false);
  });

  it("ignores an unreadable stored value", () => {
    expect(parseStoredPanelOpen("yes", false)).toBe(false);
    expect(parseStoredPanelOpen("", true)).toBe(true);
  });
});
