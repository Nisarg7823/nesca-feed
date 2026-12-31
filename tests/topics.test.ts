import { describe, expect, it } from "vitest";
import { mentionsTopic, normaliseTopics, parseTopics, toHashtag } from "@/lib/topics";

describe("parseTopics", () => {
  it("drops filler words and reports them", () => {
    expect(parseTopics("latest AI updates")).toEqual({ topics: ["AI"], ignored: ["latest", "updates"], overLimit: false });
  });
  it("keeps a filler word that is the whole topic", () => {
    expect(parseTopics("updates").topics).toEqual(["updates"]);
  });
  it("splits on commas, strips # and ignores repeats in another case", () => {
    expect(parseTopics("#AI, ai, machine  learning").topics).toEqual(["AI", "machine learning"]);
  });
  it("stops at four topics", () => {
    const result = parseTopics("a,b,c,d,e");
    expect(result.topics).toHaveLength(4);
    expect(result.overLimit).toBe(true);
  });
  it("returns nothing for blanks and symbols", () => {
    expect(parseTopics(" , !!! , ++").topics).toEqual([]);
  });
  it("keeps other scripts and symbols that matter", () => {
    expect(parseTopics("क्रिकेट, C++").topics).toEqual(["क्रिकेट", "C++"]);
  });
});

it("gives the same key whatever the order and case", () => {
  expect(normaliseTopics(["Robotics", "AI"])).toEqual(normaliseTopics(["ai", "robotics"]));
});

it("writes hashtags without spaces", () => {
  expect(toHashtag("Machine Learning")).toBe("machinelearning");
});

describe("mentionsTopic", () => {
  it("matches whole words only", () => {
    expect(mentionsTopic("She said it rained", [], ["ai"])).toBe(false);
    expect(mentionsTopic("New AI, explained", [], ["ai"])).toBe(true);
  });
  it("matches phrases in text, joined hashtags and the tag list", () => {
    expect(mentionsTopic("On machine learning", [], ["machine learning"])).toBe(true);
    expect(mentionsTopic("On #MachineLearning", [], ["machine learning"])).toBe(true);
    expect(mentionsTopic("No words here", ["MachineLearning"], ["machine learning"])).toBe(true);
  });
  it("does not take the tag 'c' for C++", () => {
    expect(mentionsTopic("Vitamins", ["c"], ["c++"])).toBe(false);
    expect(mentionsTopic("Modern C++ tips", [], ["c++"])).toBe(true);
  });
});
