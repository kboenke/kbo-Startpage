/**
 * Unit tests for helper functions in startpage.js
 * These tests focus on pure functions without DOM/Chrome API dependencies
 */

const fs = require('fs');
const path = require('path');

// Mock the browser environment before loading startpage.js
global.chrome = {
	storage: {
		sync: { get: jest.fn() },
		local: { get: jest.fn(), set: jest.fn() }
	}
};

const mockJQuery = function() {};
mockJQuery.ajax = jest.fn();
mockJQuery.each = jest.fn();
global.$ = mockJQuery;

// Read and execute the startpage.js file to get the actual functions
const startpageCode = fs.readFileSync(
	path.join(__dirname, '../src/startpage.js'),
	'utf8'
);

// Extract and evaluate just the helper functions we want to test
// This is a bit hacky but allows us to test the actual code
eval(startpageCode);

// Now getFavicon, translateWeathercode, and String.format are available
// from the actual source file

describe('String.format()', () => {
	test('formats string with single placeholder', () => {
		const result = String.format('Hello {0}!', 'World');
		expect(result).toBe('Hello World!');
	});

	test('formats string with multiple placeholders', () => {
		const result = String.format('{0} {1} {2}', 'one', 'two', 'three');
		expect(result).toBe('one two three');
	});

	test('formats string with repeated placeholders', () => {
		const result = String.format('{0} and {0}', 'test');
		expect(result).toBe('test and test');
	});

	test('formats HTML-like strings', () => {
		const result = String.format('<a href="{0}">{1}</a>', 'https://example.com', 'Link');
		expect(result).toBe('<a href="https://example.com">Link</a>');
	});

	test('handles empty string', () => {
		const result = String.format('', 'unused');
		expect(result).toBe('');
	});

	test('handles no placeholders', () => {
		const result = String.format('No placeholders here');
		expect(result).toBe('No placeholders here');
	});
});

describe('getFavicon()', () => {
	test('extracts domain from http URL', () => {
		const result = getFavicon('http://example.com/path');
		expect(result).toBe('https://www.google.com/s2/favicons?domain=example.com');
	});

	test('extracts domain from https URL', () => {
		const result = getFavicon('https://example.com/path');
		expect(result).toBe('https://www.google.com/s2/favicons?domain=example.com');
	});

	test('handles URL with query parameters', () => {
		const result = getFavicon('https://example.com/path?query=value');
		expect(result).toBe('https://www.google.com/s2/favicons?domain=example.com');
	});

	test('handles URL with hash fragment', () => {
		const result = getFavicon('https://example.com/path#section');
		expect(result).toBe('https://www.google.com/s2/favicons?domain=example.com');
	});

	test('returns custom icon for bosch.com domain', () => {
		const result = getFavicon('https://www.bosch.com/page');
		expect(result).toBe('icons/bosch.svg');
	});

	test('returns custom icon for boschdevcloud.com domain', () => {
		const result = getFavicon('https://app.boschdevcloud.com/page');
		expect(result).toBe('icons/bosch.svg');
	});

	test('handles subdomain correctly', () => {
		const result = getFavicon('https://subdomain.example.com/path');
		expect(result).toBe('https://www.google.com/s2/favicons?domain=subdomain.example.com');
	});

	test('handles URL without protocol', () => {
		const result = getFavicon('example.com/path');
		expect(result).toBe('https://www.google.com/s2/favicons?domain=example.com');
	});
});

describe('translateWeathercode()', () => {
	test('translates clear sky (0)', () => {
		const result = translateWeathercode(0);
		expect(result).toEqual({ icon: "1", descr: "Clear sky" });
	});

	test('translates mainly clear (1)', () => {
		const result = translateWeathercode(1);
		expect(result).toEqual({ icon: "2", descr: "Mainly clear" });
	});

	test('translates partly cloudy (2)', () => {
		const result = translateWeathercode(2);
		expect(result).toEqual({ icon: "A", descr: "Partly cloudy" });
	});

	test('translates overcast (3)', () => {
		const result = translateWeathercode(3);
		expect(result).toEqual({ icon: "3", descr: "Overcast" });
	});

	test('translates fog (45)', () => {
		const result = translateWeathercode(45);
		expect(result).toEqual({ icon: "B", descr: "Fog" });
	});

	test('translates rain (63)', () => {
		const result = translateWeathercode(63);
		expect(result).toEqual({ icon: "K", descr: "Rain" });
	});

	test('translates snowfall (73)', () => {
		const result = translateWeathercode(73);
		expect(result).toEqual({ icon: "I", descr: "Snowfall" });
	});

	test('translates thunderstorms (95)', () => {
		const result = translateWeathercode(95);
		expect(result).toEqual({ icon: "S", descr: "Thunderstorms" });
	});

	test('translates thunderstorms with heavy hail (99)', () => {
		const result = translateWeathercode(99);
		expect(result).toEqual({ icon: "Q", descr: "Thunderstorms with heavy hail" });
	});

	test('handles unknown weather code', () => {
		const result = translateWeathercode(999);
		expect(result).toEqual({ icon: "star", descr: "Unknown" });
	});

	test('returns object with icon and descr properties', () => {
		const result = translateWeathercode(0);
		expect(result).toHaveProperty('icon');
		expect(result).toHaveProperty('descr');
	});

	test('handles all drizzle codes correctly', () => {
		expect(translateWeathercode(51).descr).toBe("Light drizzle");
		expect(translateWeathercode(53).descr).toBe("Drizzle");
		expect(translateWeathercode(55).descr).toBe("Dense drizzle");
	});

	test('handles all shower codes correctly', () => {
		expect(translateWeathercode(80).descr).toBe("Slight showers");
		expect(translateWeathercode(81).descr).toBe("Showers");
		expect(translateWeathercode(82).descr).toBe("Violent showers");
	});
});

function createMockElement() {
	const store = {};
	return {
		data: jest.fn(function(key, value) {
			if (arguments.length === 1) {
				return store[key];
			}
			store[key] = value;
		}),
		html: jest.fn(),
		css: jest.fn()
	};
}

function createSelectorMock($feeds, $spinner) {
	const selectorMock = jest.fn((selector) => {
		if (selector === 'ul#feeds') {
			return $feeds;
		}
		if (selector === 'ul#spinner') {
			return $spinner;
		}
		return createMockElement();
	});
	selectorMock.ajax = jest.fn();
	selectorMock.each = jest.fn();
	return selectorMock;
}

describe('updateContent()', () => {
	let originalJQuery;
	let originalFeedData;
	let originalSettings;
	let $feeds;
	let $spinner;

	beforeEach(() => {
		originalJQuery = global.$;
		originalFeedData = feedData;
		originalSettings = settings;
		$feeds = createMockElement();
		$spinner = createMockElement();
		global.$ = createSelectorMock($feeds, $spinner);
		/* eslint-disable-next-line no-global-assign */
		settings = { updateInitiated: 1000 };
	});

	afterEach(() => {
		global.$ = originalJQuery;
		/* eslint-disable-next-line no-global-assign */
		feedData = originalFeedData;
		/* eslint-disable-next-line no-global-assign */
		settings = originalSettings;
	});

	test('renders sorted items, caches HTML via data(), and does not mutate feedData', () => {
		const oldItem = { icon: 'slashdot.svg', timestamp: 500, link: 'https://example.com/old', value: 'Old' };
		const newItem = { icon: 'reddit.png', timestamp: 2000, link: 'https://example.com/new', value: 'New' };
		/* eslint-disable-next-line no-global-assign */
		feedData = [oldItem, newItem];

		updateContent();

		const expectedHtml =
			"<li class='newitem'><img src='icons/reddit.png' width='16' height='16' alt='' />&nbsp;<a href='https://example.com/new'>New</a></li>" +
			"<li class='olditem'><img src='icons/slashdot.svg' width='16' height='16' alt='' />&nbsp;<a href='https://example.com/old'>Old</a></li>";

		expect(feedData).toEqual([oldItem, newItem]);
		expect($feeds.html).toHaveBeenCalledTimes(1);
		expect($feeds.html).toHaveBeenCalledWith(expectedHtml);
		expect($feeds.data).toHaveBeenCalledWith('feedHtml', expectedHtml);
		expect($spinner.css).toHaveBeenCalledWith('display', 'none');
		expect($feeds.css).toHaveBeenCalledWith('display', 'inherit');
	});

	test('skips DOM html update when feed content is unchanged', () => {
		/* eslint-disable-next-line no-global-assign */
		feedData = [
			{ icon: 'reddit.png', timestamp: 2000, link: 'https://example.com/new', value: 'New' }
		];

		updateContent();
		updateContent();

		expect($feeds.html).toHaveBeenCalledTimes(1);
		expect($feeds.data.mock.calls.filter(call => call.length === 2)).toHaveLength(1);
		expect($spinner.css).toHaveBeenCalledTimes(2);
		expect($feeds.css).toHaveBeenCalledTimes(2);
	});

	test('updates DOM html and cached data when feed content changes', () => {
		/* eslint-disable-next-line no-global-assign */
		feedData = [
			{ icon: 'reddit.png', timestamp: 2000, link: 'https://example.com/first', value: 'First' }
		];

		updateContent();

		feedData.push({ icon: 'slashdot.svg', timestamp: 3000, link: 'https://example.com/second', value: 'Second' });
		updateContent();

		const expectedUpdatedHtml =
			"<li class='newitem'><img src='icons/slashdot.svg' width='16' height='16' alt='' />&nbsp;<a href='https://example.com/second'>Second</a></li>" +
			"<li class='newitem'><img src='icons/reddit.png' width='16' height='16' alt='' />&nbsp;<a href='https://example.com/first'>First</a></li>";

		expect($feeds.html).toHaveBeenCalledTimes(2);
		expect($feeds.html).toHaveBeenLastCalledWith(expectedUpdatedHtml);
		expect($feeds.data('feedHtml')).toBe(expectedUpdatedHtml);
	});
});

describe('loadFeeds()', () => {
	let originalJQuery;
	let originalFeedData;
	let originalSettings;
	let $feeds;
	let $spinner;

	beforeEach(() => {
		jest.useFakeTimers();
		originalJQuery = global.$;
		originalFeedData = feedData;
		originalSettings = settings;
		$feeds = createMockElement();
		$spinner = createMockElement();
		global.$ = createSelectorMock($feeds, $spinner);
		/* eslint-disable-next-line no-global-assign */
		settings = { data: {}, updateTimestamp: jest.fn() };
	});

	afterEach(() => {
		jest.clearAllTimers();
		jest.useRealTimers();
		global.$ = originalJQuery;
		/* eslint-disable-next-line no-global-assign */
		feedData = originalFeedData;
		/* eslint-disable-next-line no-global-assign */
		settings = originalSettings;
	});

	test('hides feeds and shows spinner on initial load when feedHtml is not cached', () => {
		/* eslint-disable-next-line no-global-assign */
		feedData = [
			{ icon: 'reddit.png', timestamp: 500, link: 'https://example.com/stale', value: 'Stale' }
		];

		loadFeeds();

		expect(feedData).toHaveLength(0);
		expect($feeds.css).toHaveBeenCalledWith('display', 'none');
		expect($spinner.css).toHaveBeenCalledWith('display', 'inherit');
	});

	test('keeps feeds visible and does not show spinner on refresh when feedHtml is cached', () => {
		$feeds.data('feedHtml', "<li class='olditem'>cached</li>");
		/* eslint-disable-next-line no-global-assign */
		feedData = [
			{ icon: 'reddit.png', timestamp: 500, link: 'https://example.com/stale', value: 'Stale' }
		];

		loadFeeds();

		expect(feedData).toHaveLength(0);
		expect($feeds.css).not.toHaveBeenCalled();
		expect($spinner.css).not.toHaveBeenCalled();
	});
});
