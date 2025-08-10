// tests/gamification.controllers.test.js
const gamelib = require("../utils/gamification");

// --- Helpers ---
const mockReqRes = (overrides = {}) => {
  const req = {
    user: { _id: "user123" },
    body: {},
    ...overrides.req,
  };
  const res = {
    json: jest.fn().mockReturnThis(),
    status: jest.fn(function (code) {
      this.statusCode = code;
      return this;
    }),
    ...overrides.res,
  };
  const next = overrides.next || jest.fn();
  return { req, res, next };
};

const mockDoc = (overrides = {}) => ({
  _id: "doc123",
  userId: "user123",
  xp: 0,
  level: 0,
  cooldownUntil: null,
  lastActivityAt: null,
  daily: { dateKey: new Date().toDateString(), xpAwarded: 0 },
  streak: { days: 0, lastDateKey: null },
  badges: [],
  baselines: {},
  weeklyChallenge: {},
  save: jest.fn(),
  toObject: jest.fn(function () {
    const { save, toObject, ...plain } = this;
    return { ...plain };
  }),
  ...overrides,
});

// Mock model methods as a plain object (CommonJS require returns this object)
jest.mock("../model/Gamification", () => ({
  findOne: jest.fn(),
  create: jest.fn(),
  updateOne: jest.fn(),
  findById: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));

const {
  getState,
  awardXp,
  grantBadge,
  setBaseline,
  recordActivity,
  startWeekly,
  completeWeekly,
} = require("../controllers/gamificationController");
const Gamification = require("../model/Gamification");

// Spy on util functions (works because we required the namespace)
jest.spyOn(gamelib, "awardXpServer");
jest.spyOn(gamelib, "updateStreak");

beforeEach(() => {
  jest.clearAllMocks();
});

describe("gamificationController", () => {
  describe("getState", () => {
    it("returns existing state if found", async () => {
      const doc = mockDoc({ xp: 100, level: 1 });
      Gamification.findOne.mockResolvedValue(doc);

      const { req, res, next } = mockReqRes();
      await getState(req, res, next);

      expect(Gamification.findOne).toHaveBeenCalledWith({ userId: "user123" });
      expect(res.json).toHaveBeenCalledWith(doc);
      expect(next).not.toHaveBeenCalled();
    });

    it("creates state if not found", async () => {
      const created = mockDoc({ xp: 0, level: 0 });
      Gamification.findOne.mockResolvedValue(null);
      Gamification.create.mockResolvedValue(created);

      const { req, res } = mockReqRes();
      await getState(req, res, jest.fn());

      expect(Gamification.create).toHaveBeenCalledWith({ userId: "user123" });
      expect(res.json).toHaveBeenCalledWith(created);
    });
  });

  describe("awardXp", () => {
    it("creates state if not found, then awards xp via server logic", async () => {
      const doc = mockDoc({ xp: 0, level: 0 });
      const updated = mockDoc({ xp: 25, level: 0 });

      Gamification.findOne.mockResolvedValue(null);
      Gamification.create.mockResolvedValue(doc);
      gamelib.awardXpServer.mockReturnValue({
        state: { ...doc.toObject(), xp: 25, level: 0 },
        granted: 25,
      });
      gamelib.updateStreak.mockReturnValue({ days: 1, lastDateKey: "today" });
      Gamification.updateOne.mockResolvedValue({ acknowledged: true });
      Gamification.findById.mockResolvedValue(updated);

      const { req, res } = mockReqRes({ req: { body: { amount: 25 } } });
      await awardXp(req, res, jest.fn());

      expect(Gamification.findOne).toHaveBeenCalledWith({ userId: "user123" });
      expect(Gamification.create).toHaveBeenCalledWith({ userId: "user123" });
      expect(gamelib.awardXpServer).toHaveBeenCalled();
      expect(gamelib.updateStreak).toHaveBeenCalledWith(doc.streak);
      expect(Gamification.updateOne).toHaveBeenCalledWith(
        { _id: doc._id },
        expect.objectContaining({ xp: 25 })
      );
      expect(Gamification.findById).toHaveBeenCalledWith(doc._id);
      expect(res.json).toHaveBeenCalledWith({ granted: 25, state: updated, meta: {} });
    });

    it("returns granted:0 if awardXpServer clamps to zero", async () => {
      const doc = mockDoc({ xp: 299, level: 1, daily: { dateKey: "today", xpAwarded: 299 } });
      Gamification.findOne.mockResolvedValue(doc);
      gamelib.awardXpServer.mockReturnValue({
        state: doc.toObject(),
        granted: 0,
      });
      gamelib.updateStreak.mockReturnValue({ days: 2, lastDateKey: "today" });
      Gamification.updateOne.mockResolvedValue({ acknowledged: true });
      Gamification.findById.mockResolvedValue(doc);

      const { req, res } = mockReqRes({ req: { body: { amount: 50, meta: { reason: "test" } } } });
      await awardXp(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith({ granted: 0, state: doc, meta: { reason: "test" } });
    });
  });

  describe("grantBadge", () => {
    it("400 when id missing", async () => {
      const { req, res } = mockReqRes({ req: { body: {} } });
      await grantBadge(req, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: "Missing badge id" });
    });

    it("adds badge via $addToSet", async () => {
      const updated = mockDoc({ badges: ["SOLID_FIT"] });
      Gamification.findOneAndUpdate.mockResolvedValue(updated);

      const { req, res } = mockReqRes({ req: { body: { id: "SOLID_FIT" } } });
      await grantBadge(req, res, jest.fn());

      expect(Gamification.findOneAndUpdate).toHaveBeenCalledWith(
        { userId: "user123" },
        expect.objectContaining({ $addToSet: { badges: "SOLID_FIT" } }),
        { new: true, upsert: true }
      );
      expect(res.json).toHaveBeenCalledWith(updated);
    });
  });

  describe("setBaseline", () => {
    it("sets baselines.firstAnalysis", async () => {
      const updated = mockDoc({ baselines: { firstAnalysis: { matchScore: 70 } } });
      Gamification.findOneAndUpdate.mockResolvedValue(updated);

      const { req, res } = mockReqRes({
        req: { body: { firstAnalysis: { matchScore: 70, keywordPresenceScore: 80, keywordsFound: ["x"] } } },
      });
      await setBaseline(req, res, jest.fn());

      expect(Gamification.findOneAndUpdate).toHaveBeenCalledWith(
        { userId: "user123" },
        expect.objectContaining({
          $set: expect.objectContaining({
            "baselines.firstAnalysis": { matchScore: 70, keywordPresenceScore: 80, keywordsFound: ["x"] },
          }),
        }),
        { new: true, upsert: true }
      );
      expect(res.json).toHaveBeenCalledWith(updated);
    });
  });

  describe("recordActivity", () => {
    it("updates streak and lastActivityAt", async () => {
      const doc = mockDoc({ streak: { days: 0, lastDateKey: null } });
      const saved = { ...doc, save: jest.fn() };

      Gamification.findOne.mockResolvedValue(doc);
      gamelib.updateStreak.mockReturnValue({ days: 1, lastDateKey: "today" });
      saved.save.mockResolvedValue(saved);
      doc.save = saved.save;

      const { req, res } = mockReqRes();
      await recordActivity(req, res, jest.fn());

      expect(gamelib.updateStreak).toHaveBeenCalledWith({ days: 0, lastDateKey: null });
      expect(doc.save).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(doc);
      expect(doc.streak).toEqual({ days: 1, lastDateKey: "today" });
      expect(doc.lastActivityAt).toBeInstanceOf(Date);
    });
  });

  describe("startWeekly", () => {
    it("starts weekly challenge active", async () => {
      const updated = mockDoc({ weeklyChallenge: { id: "W1", active: true } });
      Gamification.findOneAndUpdate.mockResolvedValue(updated);

      const { req, res } = mockReqRes({
        req: { body: { challenge: { id: "W1", title: "Do X", rewardXp: 150 } } },
      });
      await startWeekly(req, res, jest.fn());

      expect(Gamification.findOneAndUpdate).toHaveBeenCalledWith(
        { userId: "user123" },
        expect.objectContaining({
          $set: expect.objectContaining({
            weeklyChallenge: expect.objectContaining({ id: "W1", active: true }),
          }),
        }),
        { new: true, upsert: true }
      );
      expect(res.json).toHaveBeenCalledWith(updated);
    });
  });

  describe("completeWeekly", () => {
    it("no doc → returns empty object", async () => {
      Gamification.findOne.mockResolvedValue(null);

      const { req, res } = mockReqRes();
      await completeWeekly(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith({});
    });

    it("inactive challenge → returns doc unchanged", async () => {
      const doc = mockDoc({ weeklyChallenge: { id: "W1", active: false } });
      Gamification.findOne.mockResolvedValue(doc);

      const { req, res } = mockReqRes();
      await completeWeekly(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith(doc);
    });

    it("completes active challenge, pays out on server, deactivates", async () => {
      const doc = mockDoc({
        xp: 10,
        weeklyChallenge: { id: "W1", active: true, rewardXp: 150 },
      });
      const final = mockDoc({
        xp: 160,
        weeklyChallenge: { id: "W1", active: false, completedAt: new Date() },
      });

      Gamification.findOne.mockResolvedValue(doc);
      gamelib.awardXpServer.mockReturnValue({
        state: { ...doc.toObject(), xp: 160, level: 0 },
        granted: 150,
      });
      Gamification.updateOne.mockResolvedValue({ acknowledged: true });
      Gamification.findById.mockResolvedValue(final);

      const { req, res } = mockReqRes();
      await completeWeekly(req, res, jest.fn());

      expect(gamelib.awardXpServer).toHaveBeenCalledWith(expect.any(Object), 150);
      expect(Gamification.updateOne).toHaveBeenCalledWith(
        { _id: doc._id },
        expect.objectContaining({
          xp: 160,
          weeklyChallenge: expect.objectContaining({ active: false }),
        })
      );
      expect(res.json).toHaveBeenCalledWith(final);
    });
  });
});
