/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_4251484897")

  // add field
  collection.fields.addAt(1, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_2440983710",
    "hidden": false,
    "id": "relation517545930",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "top",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  // add field
  collection.fields.addAt(2, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_2440983710",
    "hidden": false,
    "id": "relation2304733860",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "bottom",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  // add field
  collection.fields.addAt(3, new Field({
    "cascadeDelete": false,
    "collectionId": "pbc_2440983710",
    "hidden": false,
    "id": "relation349143447",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "shoes",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_4251484897")

  // remove field
  collection.fields.removeById("relation517545930")

  // remove field
  collection.fields.removeById("relation2304733860")

  // remove field
  collection.fields.removeById("relation349143447")

  return app.save(collection)
})
