function toJSONPlugin(schema, excludeFields = []) {
  schema.set('toJSON', {
    virtuals: true,
    transform: (_doc, ret) => {
      ret.id = ret._id.toString();
      delete ret._id;
      delete ret.__v;
      for (const field of excludeFields) delete ret[field];
    },
  });
}

module.exports = toJSONPlugin;
