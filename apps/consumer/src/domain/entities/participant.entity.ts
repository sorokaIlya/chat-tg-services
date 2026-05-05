import { ParticipantKind } from '../value-objects/participant-kind.vo';

export class ParticipantEntity {
  constructor(
    public readonly id: string,
    public readonly kind: ParticipantKind,
    public readonly displayName: string,
  ) {}
}
