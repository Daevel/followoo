from pydantic import BaseModel, Field, model_validator


class CreateSnapshotRequest(BaseModel):
    # Already client-encrypted (AES-GCM) with the unlocked master key - see
    # src/features/sync/crypto/. Never a plaintext InstagramAnalysisResult.
    encrypted_blob: str = Field(min_length=1)
    iv: str = Field(min_length=1)
    # Optional small label, client-encrypted with the same key (today only
    # the export date). Sent together or not at all.
    encrypted_meta: str | None = Field(default=None, min_length=1)
    meta_iv: str | None = Field(default=None, min_length=1)

    @model_validator(mode="after")
    def _meta_comes_in_pairs(self) -> "CreateSnapshotRequest":
        if (self.encrypted_meta is None) != (self.meta_iv is None):
            raise ValueError("encrypted_meta and meta_iv must be sent together")
        return self
