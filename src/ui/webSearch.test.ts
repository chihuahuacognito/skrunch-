import { imageSearchUrl } from './webSearch';

test('searches images for the exercise name plus "exercise"', () => {
  expect(imageSearchUrl('Seated Figure-4 Stretch')).toBe(
    'https://www.google.com/search?tbm=isch&q=Seated%20Figure-4%20Stretch%20exercise',
  );
});

test('escapes characters that would break the query', () => {
  expect(imageSearchUrl('90/90 & Hip')).toBe('https://www.google.com/search?tbm=isch&q=90%2F90%20%26%20Hip%20exercise');
});
