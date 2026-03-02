/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_4251484897")

  // add field
  collection.fields.addAt(4, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_2440983710",
    "hidden": false,
    "id": "relation1295977829",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "extra",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_4251484897")

  // remove field
  collection.fields.removeById("relation1295977829")

  return app.save(collection)
})
