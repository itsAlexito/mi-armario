/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_2440983710")

  // add field
  collection.fields.addAt(3, new Field({
    "hidden": false,
    "id": "bool3644938061",
    "name": "dirty",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "bool"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2440983710")

  // remove field
  collection.fields.removeById("bool3644938061")

  return app.save(collection)
})
