import { describe, expect, it } from 'vitest';
import { createProgram } from './program.js';

describe('createProgram', () => {
  it('names the program plantbase', () => {
    expect(createProgram().name()).toBe('plantbase');
  });

  it('registers an ask command', () => {
    const askCommand = createProgram().commands.find(
      (command) => command.name() === 'ask',
    );
    expect(askCommand).toBeDefined();
  });
});
