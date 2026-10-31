const UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWERCASE = "abcdefghijkmnpqrstuvwxyz";
const NUMBERS = "23456789";
const SYMBOLS = "!@#$%^&*";
const ALL_CHARACTERS = UPPERCASE + LOWERCASE + NUMBERS + SYMBOLS;
const UINT32_RANGE = 0x100000000;

const secureRandomIndex = (limit) => {
  const values = new Uint32Array(1);
  const unbiasedRange = UINT32_RANGE - (UINT32_RANGE % limit);

  do {
    globalThis.crypto.getRandomValues(values);
  } while (values[0] >= unbiasedRange);

  return values[0] % limit;
};

const randomCharacter = (characters) => characters[secureRandomIndex(characters.length)];

export const generateStrongPassword = (length = 14) => {
  const passwordLength = Math.max(length, 4);
  const characters = [
    randomCharacter(UPPERCASE),
    randomCharacter(LOWERCASE),
    randomCharacter(NUMBERS),
    randomCharacter(SYMBOLS),
  ];

  while (characters.length < passwordLength) {
    characters.push(randomCharacter(ALL_CHARACTERS));
  }

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = secureRandomIndex(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }

  return characters.join("");
};
