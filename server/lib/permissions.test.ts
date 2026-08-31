import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { hasPermission, Permission } from '@server/lib/permissions';

describe('Discover layout permission', () => {
  it('allows users with the dedicated permission', () => {
    assert.equal(
      hasPermission(Permission.MANAGE_DISCOVER, Permission.MANAGE_DISCOVER),
      true
    );
  });

  it('denies users without the dedicated permission', () => {
    assert.equal(
      hasPermission(Permission.MANAGE_DISCOVER, Permission.REQUEST),
      false
    );
  });

  it('continues to allow administrators', () => {
    assert.equal(
      hasPermission(Permission.MANAGE_DISCOVER, Permission.ADMIN),
      true
    );
  });
});
