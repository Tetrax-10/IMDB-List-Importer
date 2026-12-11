// ==UserScript==
// @name            IMDB List Importer
// @namespace       Tetrax-10
// @include         https://www.imdb.com/list/*/edit*
// @version         11.0
// @license         GNU General Public License v3.0 or later
// @description	    Import list of titles or people in the imdb list, or clear the whole list
// @run-at          document-idle
// @grant           none
// ==/UserScript==

var request_data_add_item = {
    query: "mutation AddConstToList($listId: ID!, $constId: ID!, $includeListItemMetadata: Boolean!, $refTagQueryParam: String, $originalTitleText: Boolean) {\n  addItemToList(input: {listId: $listId, item: {itemElementId: $constId}}) {\n    listId\n    modifiedItem {\n      ...EditListItemMetadata\n      listItem @include(if: $includeListItemMetadata) {\n        ... on Title {\n          ...TitleListItemMetadata\n        }\n        ... on Name {\n          ...NameListItemMetadata\n        }\n        ... on Image {\n          ...ImageListItemMetadata\n        }\n        ... on Video {\n          ...VideoListItemMetadata\n        }\n      }\n    }\n  }\n}\n\nfragment EditListItemMetadata on ListItemNode {\n  itemId\n  createdDate\n  absolutePosition\n  description {\n    originalText {\n      markdown\n      plaidHtml(showLineBreak: true)\n      plainText\n    }\n  }\n}\n\nfragment TitleListItemMetadata on Title {\n  ...TitleListItemMetadataEssentials\n  latestTrailer {\n    id\n  }\n  plot {\n    plotText {\n      plainText\n    }\n  }\n  releaseDate {\n    day\n    month\n    year\n  }\n  productionStatus(useEntitlement: false) {\n    currentProductionStage {\n      id\n      text\n    }\n  }\n}\n\nfragment TitleListItemMetadataEssentials on Title {\n  ...BaseTitleCard\n  series {\n    displayableEpisodeNumber {\n      displayableSeason {\n        text\n      }\n      episodeNumber {\n        text\n      }\n    }\n    series {\n      id\n      originalTitleText {\n        text\n      }\n      releaseYear {\n        endYear\n        year\n      }\n      titleText {\n        text\n      }\n    }\n  }\n}\n\nfragment BaseTitleCard on Title {\n  id\n  titleText {\n    text\n  }\n  titleType {\n    id\n    text\n    canHaveEpisodes\n    displayableProperty {\n      value {\n        plainText\n      }\n    }\n  }\n  originalTitleText {\n    text\n  }\n  primaryImage {\n    id\n    width\n    height\n    url\n    caption {\n      plainText\n    }\n  }\n  releaseYear {\n    year\n    endYear\n  }\n  ratingsSummary {\n    aggregateRating\n    voteCount\n  }\n  runtime {\n    seconds\n  }\n  originalRuntime {\n    seconds\n  }\n  certificate {\n    rating\n  }\n  canRate {\n    isRatable\n  }\n  titleGenres {\n    genres(limit: 3) {\n      genre {\n        text\n      }\n    }\n  }\n}\n\nfragment NameListItemMetadata on Name {\n  id\n  primaryImage {\n    url\n    caption {\n      plainText\n    }\n    width\n    height\n  }\n  nameText {\n    text\n  }\n  primaryProfessions {\n    category {\n      text\n    }\n  }\n  professions {\n    profession {\n      text\n    }\n  }\n  knownForV2(limit: 1) {\n    credits {\n      title {\n        id\n        originalTitleText {\n          text\n        }\n        titleText {\n          text\n        }\n        titleType {\n          canHaveEpisodes\n        }\n        releaseYear {\n          year\n          endYear\n        }\n      }\n      episodeCredits(first: 0) {\n        yearRange {\n          year\n          endYear\n        }\n      }\n    }\n  }\n  bio {\n    displayableArticle {\n      body {\n        plaidHtml(\n          queryParams: $refTagQueryParam\n          showOriginalTitleText: $originalTitleText\n        )\n      }\n    }\n  }\n}\n\nfragment ImageListItemMetadata on Image {\n  id\n  url\n  height\n  width\n  caption {\n    plainText\n  }\n  names(limit: 4) {\n    id\n    nameText {\n      text\n    }\n  }\n  titles(limit: 1) {\n    id\n    titleText {\n      text\n    }\n    originalTitleText {\n      text\n    }\n    releaseYear {\n      year\n      endYear\n    }\n  }\n}\n\nfragment VideoListItemMetadata on Video {\n  id\n  thumbnail {\n    url\n    width\n    height\n  }\n  name {\n    value\n    language\n  }\n  description {\n    value\n    language\n  }\n  runtime {\n    unit\n    value\n  }\n  primaryTitle {\n    id\n    originalTitleText {\n      text\n    }\n    titleText {\n      text\n    }\n    titleType {\n      canHaveEpisodes\n    }\n    releaseYear {\n      year\n      endYear\n    }\n  }\n}",
    operationName: "AddConstToList",
    variables: {
        listId: "",
        constId: "",
        includeListItemMetadata: true,
        refTagQueryParam: "lsedt_add_items",
        originalTitleText: false,
    },
}

var request_data_add_description = {
    query: "mutation EditListItemDescription($listId: ID!, $itemId: ID!, $itemDescription: String!) {\n  editListItemDescription(\n    input: {listId: $listId, itemId: $itemId, itemDescription: $itemDescription}\n  ) {\n    formattedItemDescription {\n      originalText {\n        markdown\n        plaidHtml(showLineBreak: true)\n        plainText\n      }\n    }\n  }\n}",
    operationName: "EditListItemDescription",
    variables: {
        listId: "",
        itemId: "",
        itemDescription: "",
    },
}

var request_data_reorder_item = {
    query: "mutation reorderListItems($input: ReorderListInput!) {\n  reorderList(input: $input) {\n    listId\n  }\n}",
    operationName: "reorderListItems",
    variables: {
        input: {
            newPositions: [
                /*{
                    "position": -1,
                    "itemId": ""
                }*/
            ],
            listId: "",
        },
    },
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const ROOT_ID = "imdb-list-importer-root"

const SELECTORS = {
    // Items of the list that is currently loaded on the page (max 250 at a time)
    listItems: "ul.ipc-metadata-list > div",
    selectAll: "#list-edit-select-all-items",
    deleteItems: 'button[data-testid="list-edit-delete-items"]',
    confirmDelete: 'button[data-testid="dlp-delete-btn"]',
}

// The clearing progress lives in sessionStorage so it survives the page reloads between batches.
// This is what makes the confirmation appear only once.
const CLEAR_STATE_KEY = "imdb_list_importer_clear_state"
// Progress older than this is considered abandoned and is never resumed.
const CLEAR_STATE_MAX_AGE = 10 * 60 * 1000
// How many reloads in a row may show the same items before we conclude that nothing is being deleted.
const MAX_STALLED_BATCHES = 2
// These are failure guards only, nothing waits for them when everything works:
// every step continues the moment its element appears / its condition becomes true.
const EMPTY_LIST_TIMEOUT = 8000 // no items showed up after a reload => the list is empty => done
const STEP_TIMEOUT = 20000 // a step of a batch (checkbox, buttons, deletion) never happened => error

class StepTimeoutError extends Error {
    constructor(what) {
        super("Timed out waiting for " + what + ".")
        this.name = "StepTimeoutError"
    }
}

function abortError() {
    let error = new Error("Aborted")
    error.name = "AbortError"
    return error
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

var elements = {}
var formBuildFailed = false
var statusMessage = ""
var syncScheduled = false
var currentOperation = null // null | "import" | "clear"
var clearController = null // AbortController of the running clear operation

function log(level, message) {
    console.log("(IMDB List Importer) " + level + ": " + message)
}

function setStatus(message) {
    statusMessage = message
    if (elements.status && elements.status.textContent !== message) {
        elements.status.textContent = message
    }
}

function getListId() {
    let match = /\/list\/(ls[0-9]+)/.exec(location.pathname)
    return match === null ? null : match[1]
}

// ---------------------------------------------------------------------------
// Form (root) creation and keeping it attached to the DOM
// ---------------------------------------------------------------------------

function createHTMLForm() {
    let form = {}

    let root = createRoot()
    form.root = root
    form.text = createTextField(root)

    if (isFileAPISupported()) {
        form.file = createFileInput(root)
        form.isFromFile = createFromFileCheckbox(root)
    } else {
        createFileAPINotSupportedMessage(root)
    }

    form.isCSV = createCSVCheckbox(root)
    form.isUnique = createUniqueCheckbox(root)

    form.isReverse = createReverseCheckbox(root)
    form.insert = createInsertRadio(root)
    form.insertOther = createInsertOtherInput(root)

    form.status = createStatusBar(root)

    form.importButton = createImportButton(root)
    form.clear = createClearButton(root)

    return form
}

function isFileAPISupported() {
    return window.File && window.FileReader && window.FileList && window.Blob
}

// Creates the root element only. It is attached to the page by ensureRoot().
function createRoot() {
    let root = document.createElement("div")
    root.id = ROOT_ID
    root.setAttribute("class", "search-bar ipc-list-card--base ipc-list-card--border-line")
    root.style.height = "initial"
    root.style.marginTop = "30px"
    root.style.marginBottom = "30px"
    root.style.padding = "10px"

    return root
}

// Makes sure the form exists and is attached to the page.
// IMDb sometimes re-renders the page after it loaded and drops our root; this puts the very same root
// (with whatever was typed into it) back as soon as the container is available again.
function ensureRoot() {
    if (elements.root && elements.root.isConnected) return
    if (formBuildFailed) return

    let container = document.querySelector("section.ipc-page-section--base")
    if (container === null) return // not rendered (yet), we are called again on the next DOM change

    if (!elements.root) {
        try {
            elements = createHTMLForm()
        } catch (message) {
            formBuildFailed = true
            log("❌ Error", message)
            return
        }
        if (statusMessage) {
            elements.status.textContent = statusMessage
        }
    }

    container.insertBefore(elements.root, container.children[1] || null)
}

function syncUI() {
    try {
        ensureRoot()
        updateControls()
    } catch (message) {
        log("❌ Error", message)
    }
}

function onDocumentMutations(records) {
    // Ignore changes we made ourselves inside the form
    if (elements.root && records.every((record) => elements.root.contains(record.target))) return
    if (syncScheduled) return
    syncScheduled = true
    Promise.resolve().then(function () {
        syncScheduled = false
        syncUI()
    })
}

function createTextField(root) {
    let text = document.createElement("textarea")
    text.style = "background-color: white; width: 100%; height: 100px; overflow: initial;"
    root.appendChild(text)
    root.appendChild(document.createElement("br"))

    return text
}

function createFileInput(root) {
    let file = document.createElement("input")
    file.type = "file"
    file.disabled = true
    file.style.marginBottom = "10px"
    root.appendChild(file)
    root.appendChild(document.createElement("br"))

    return file
}

function createFromFileCheckbox(root) {
    let isFromFile = createCheckbox("Import from file (otherwise import from text)")
    root.appendChild(isFromFile.label)
    root.appendChild(document.createElement("br"))

    isFromFile.checkbox.addEventListener("change", fromFileOrTextChangeHandler, false)

    return isFromFile.checkbox
}

function createCheckbox(textContent) {
    let checkbox = document.createElement("input")
    checkbox.type = "checkbox"
    checkbox.style = "width: initial;"

    let text = document.createElement("span")
    text.style = "font-weight: normal;"
    text.textContent = textContent

    let label = document.createElement("label")
    label.appendChild(checkbox)
    label.appendChild(text)

    return { label: label, checkbox: checkbox }
}

function createRadio(name, value, textContent) {
    let radio = document.createElement("input")
    radio.type = "radio"
    radio.style = "width: initial;"
    radio.name = name
    radio.value = value

    let text = document.createElement("span")
    text.style = "font-weight: normal;"
    text.textContent = textContent

    let label = document.createElement("label")
    label.appendChild(radio)
    label.appendChild(text)

    return { label: label, radio: radio }
}

function fromFileOrTextChangeHandler(event) {
    let isChecked = event.target.checked
    elements.text.disabled = isChecked
    elements.file.disabled = !isChecked
}

function createFileAPINotSupportedMessage(root) {
    let notSupported = document.createElement("div")
    notSupported.style = "font-weight: normal;"
    notSupported.style.marginTop = "10px"
    notSupported.style.marginBottom = "10px"
    notSupported.textContent = "Your browser does not support File API for reading local files."
    root.appendChild(notSupported)
}

function createCSVCheckbox(root) {
    let isCSV = createCheckbox("Data from .csv file (otherwise extract ids from text)")
    isCSV.checkbox.checked = true
    root.appendChild(isCSV.label)
    root.appendChild(document.createElement("br"))

    return isCSV.checkbox
}

function createUniqueCheckbox(root) {
    let isUnique = createCheckbox("Add only unique elements")
    root.appendChild(isUnique.label)
    root.appendChild(document.createElement("br"))

    return isUnique.checkbox
}

function createReverseCheckbox(root) {
    let isReverse = createCheckbox("Reverse Items on Insertion")
    root.appendChild(document.createElement("br"))
    root.appendChild(isReverse.label)
    root.appendChild(document.createElement("br"))

    return isReverse.checkbox
}

function createInsertRadio(root) {
    let insertBegin = createRadio("imdb_list_importer_insert", "1", "Insert in the Beginning")
    let insertEnd = createRadio("imdb_list_importer_insert", "-1", "Insert in the End")
    let insertOther = createRadio("imdb_list_importer_insert", "0", "Insert in Other Position")

    insertEnd.radio.checked = true

    root.appendChild(insertBegin.label)
    root.appendChild(document.createElement("br"))
    root.appendChild(insertEnd.label)
    root.appendChild(document.createElement("br"))
    root.appendChild(insertOther.label)
    root.appendChild(document.createElement("br"))

    insertBegin.radio.addEventListener("change", isOtherHandler, false)
    insertEnd.radio.addEventListener("change", isOtherHandler, false)
    insertOther.radio.addEventListener("change", isOtherHandler, false)

    return { begin: insertBegin.radio, end: insertEnd.radio, other: insertOther.radio }
}

function createInsertOtherInput(root) {
    let insertOtherInput = document.createElement("input")
    insertOtherInput.type = "text"
    insertOtherInput.disabled = true
    root.appendChild(insertOtherInput)
    root.appendChild(document.createElement("br"))
    root.appendChild(document.createElement("br"))

    return insertOtherInput
}

function isOtherHandler(event) {
    let isDisable = event.target.value != "0"
    elements.insertOther.disabled = isDisable
}

function createStatusBar(root) {
    let status = document.createElement("div")
    status.textContent = "Set-up parameters. Insert text or choose file. Press 'Import List' button."
    status.style.marginTop = "10px"
    status.style.marginBottom = "10px"
    root.appendChild(status)

    return status
}

function createImportButton(root) {
    let importList = document.createElement("button")
    importList.class = "btn"
    importList.textContent = "Import List"
    root.appendChild(importList)

    importList.addEventListener("click", importListClickHandler, false)

    return importList
}

function createClearButton(root) {
    let clear = document.createElement("button")
    clear.class = "btn"
    clear.textContent = "⚠️ Clear List"
    clear.style.marginLeft = "10px"
    // clear.disabled = true
    root.appendChild(clear)

    clear.addEventListener("click", clearClickHandler, false)

    return clear
}

// Only touches the DOM when something actually changed, so we never trigger our own mutation observer needlessly.
function updateControls() {
    if (!elements.clear) return

    let isClearing = currentOperation === "clear"
    let isBusy = currentOperation !== null
    let hasItems = getListItems().length > 0

    setButton(
        elements.clear,
        isClearing ? "🚫 Stop Clearing" : "⚠️ Clear List",
        isClearing ? false : isBusy || !hasItems,
        isClearing ? "Stop clearing the list" : hasItems ? "Delete every item of this list" : "There are no items on this page to delete"
    )
    setButton(elements.importButton, "Import List", isBusy, "")
}

function setButton(button, text, disabled, title) {
    if (button.textContent !== text) button.textContent = text
    if (button.disabled !== disabled) button.disabled = disabled
    if (button.title !== title) button.title = title
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

function importListClickHandler(event) {
    if (elements.hasOwnProperty("isFromFile") && elements.isFromFile.checked) {
        readFile()
    } else {
        importList(extractItems(elements.text.value))
    }
}

function readFile() {
    let file = elements.file.files[0]
    if (file !== undefined) {
        log("Info", "Reading file " + file.name)
        setStatus("Reading file " + file.name)
        let fileReader = new FileReader()
        fileReader.onload = fileOnloadHandler
        fileReader.readAsText(file)
    } else {
        setStatus("Error: File is not selected")
    }
}

function fileOnloadHandler(event) {
    if (event.target.error === null) {
        importList(extractItems(event.target.result))
    } else {
        log("❌ Error", event.target.error)
        setStatus("Error: " + event.target.error)
    }
}

function extractItems(text) {
    try {
        let itemRegExp = getRegExpForItems()

        if (elements.isCSV.checked) {
            return extractItemsFromCSV(itemRegExp, text)
        } else {
            return extractItemsFromText(itemRegExp, text)
        }
    } catch (message) {
        log("❌ Error", message)
        setStatus("Error: " + message)
        return []
    }
}

function getRegExpForItems() {
    return "[a-z]{2}[0-9]{7,8}"
}

function extractItemsFromCSV(re, text) {
    let table = parseCSV(text)
    let fields = findFieldNumbers(table)

    if (fields.description !== -1) {
        log("Info", "Found csv file fields Const(" + fields.const + ") and Description(" + fields.description + ")")
    } else {
        log("Info", "Found csv file field Const(" + fields.const + "). Description field is not found.")
    }

    re = new RegExp("^" + re + "$")
    let items = []
    // Add elements to the list
    for (let i = 1; i < table.length; i++) {
        let row = table[i]
        if (re.exec(row[fields.const]) === null) {
            throw "Invalid 'const' field format on line " + (i + 1)
        }
        if (elements.isUnique.checked) {
            let exists = items.findIndex(function (v) {
                return v.const === row[fields.const]
            })
            if (exists !== -1) continue
        }
        items.push({ const: row[fields.const], description: fields.description == -1 ? "" : row[fields.description] })
    }

    return items
}

function parseCSV(text) {
    let lines = text.split(/\r|\n/)
    let table = []
    for (let i = 0; i < lines.length; i++) {
        if (isEmpty(lines[i])) {
            continue
        }
        let isInsideString = false
        let row = [""]
        for (let j = 0; j < lines[i].length; j++) {
            if (!isInsideString && lines[i][j] === ",") {
                row.push("")
            } else if (lines[i][j] === '"') {
                isInsideString = !isInsideString
            } else {
                row[row.length - 1] += lines[i][j]
            }
        }
        table.push(row)
        if (isInsideString) {
            throw 'Wrong number of " on line ' + (i + 1)
        }
        if (row.length != table[0].length) {
            throw "Wrong number of fields on line " + (i + 1) + ". Expected " + table[0].length + " but found " + row.length + "."
        }
    }

    return table
}

function isEmpty(str) {
    return str.trim().length === 0
}

function findFieldNumbers(table) {
    let fieldNames = table[0]
    let fieldNumbers = { const: -1, description: -1 }

    for (let i = 0; i < fieldNames.length; i++) {
        let fieldName = fieldNames[i].toLowerCase().trim()
        if (fieldName === "const") {
            fieldNumbers.const = i
        } else if (fieldName === "description") {
            fieldNumbers.description = i
        }
    }

    if (fieldNumbers.const === -1) {
        throw "Field 'const' not found."
    }
    return fieldNumbers
}

function extractItemsFromText(re, text) {
    re = new RegExp(re)
    let items = []
    let e
    while ((e = re.exec(text)) !== null) {
        let flag = ""
        if (elements.isUnique.checked) flag = "g"
        text = text.replace(new RegExp(e[0], flag), "")
        items.push({ const: e[0], description: "" })
    }
    return items
}

async function getNewImdbId(oldId) {
    const url = `https://www.imdb.com/title/${oldId}/`
    try {
        const response = await fetch(url, {
            method: "HEAD",
            redirect: "follow",
        })

        const newId = response.url?.match(/\/title\/(tt\d+)\/?/)?.[1] || null

        if (newId && oldId !== newId) {
            return newId
        }

        return false
    } catch (error) {
        console.error(error)
        return false
    }
}

// Wrapper that makes sure an import and a clear never run at the same time
async function importList(list) {
    if (list.length === 0 || currentOperation !== null) return

    currentOperation = "import"
    updateControls()
    try {
        await runImport(list)
    } finally {
        currentOperation = null
        updateControls()
    }
}

async function runImport(list) {
    let list_id = getListId()

    if (elements.isReverse.checked) {
        list.reverse()
    }

    let items = []
    for (let i = 0; i < list.length; ++i) {
        log("Info", `Adding element ${String(i + 1)}: ${list[i].const}...`)

        request_data_add_item.variables.listId = list_id
        request_data_add_item.variables.constId = list[i].const
        let response = await sendRequest(request_data_add_item)

        if (!response) {
            const newId = await getNewImdbId(list[i].const)
            if (newId) {
                request_data_add_item.variables.constId = newId
                response = await sendRequest(request_data_add_item)
                if (response) {
                    const message = `ℹ️ IMDb ID changed for ${list[i].const} => ${newId}`
                    log("Info", message)
                    const div = document.createElement("div")
                    div.textContent = message
                    div.style.marginTop = "10px"
                    div.style.marginBottom = "10px"
                    elements.root.appendChild(div)
                }
            }
        }
        if (!response) {
            log("❌ Error", `Error while importing: ${list[i].const}`)
            setStatus(`Imported ${String(i)} of ${list.length}. ❌ Error while importing.`)
            return
        }

        let listItemId = response.data.addItemToList.modifiedItem.itemId
        log("Info", `✅ ${list[i].const} added as ${listItemId}`)
        items.push(listItemId)

        if (list[i].description.length !== 0) {
            log("Info", `Adding description to ${listItemId}...`)
            request_data_add_description.variables.listId = list_id
            request_data_add_description.variables.itemId = listItemId
            request_data_add_description.variables.itemDescription = list[i].description
            let response = await sendRequest(request_data_add_description)
            if (!response) {
                log("❌ Error", `Error while adding description for: ${list[i].const}`)
                setStatus(`Imported ${String(i)} of ${list.length}. ❌ Error while adding description.`)
                return
            }
        }

        setStatus(`Imported ${String(i + 1)} of ${list.length}.`)
    }

    let insertPosition = -1
    if (elements.insert.begin.checked) {
        insertPosition = 1
    } else if (elements.insert.other.checked) {
        insertPosition = Number(elements.insertOther.value)
        if (isNaN(insertPosition) || insertPosition < 1) {
            insertPosition = -1
        }
    }
    if (insertPosition != -1) {
        request_data_reorder_item.variables.input.newPositions = []
        request_data_reorder_item.variables.input.listId = list_id

        for (let i = items.length - 1; i >= 0; i--) {
            request_data_reorder_item.variables.input.newPositions.push({
                position: insertPosition,
                itemId: items[i],
            })
        }

        log("Info", `Moving items to position ${insertPosition}...`)
        let response = await sendRequest(request_data_reorder_item)
        if (!response) {
            log("❌ Error", "❌ Error while moving items to position.")
            setStatus("❌ Error while moving items to position.")
            return
        }
        log("Info", "✅ Item(s) position changed.")
    }
}

async function sendRequest(data) {
    try {
        const response = await fetch("https://api.graphql.imdb.com/", {
            credentials: "include",
            headers: {
                Accept: "application/graphql+json, application/json",
                "content-type": "application/json",
                "x-imdb-client-name": "imdb-web-next",
            },
            referrer: "https://www.imdb.com/",
            body: JSON.stringify(data),
            method: "POST",
            mode: "cors",
        })

        if (!response.ok) {
            return false
        }

        const jsonResponse = await response.json()
        if (jsonResponse.hasOwnProperty("errors")) {
            return false
        }

        return jsonResponse
    } catch (error) {
        console.error(error)
        return false
    }
}

// ---------------------------------------------------------------------------
// Clear list
//
// IMDb only shows 250 items per page load, so clearing a big list is a chain of batches:
//   select all -> delete -> confirm -> wait until the items are gone -> reload -> next batch ...
// The chain survives the reloads through the state saved in sessionStorage. The user confirms once
// (on the click), every later batch resumes silently until the list is empty, an error happens,
// or the user presses "Stop Clearing".
// ---------------------------------------------------------------------------

function getListItems() {
    return Array.from(document.querySelectorAll(SELECTORS.listItems)).filter(function (item) {
        return item.closest("nav, header, footer") === null
    })
}

// Identifies what is currently shown, used to detect a reload that deleted nothing
function getListSignature() {
    let items = getListItems()
    let first = items.length > 0 ? items[0].querySelector("a[href]") : null
    let last = items.length > 0 ? items[items.length - 1].querySelector("a[href]") : null
    return [items.length, first && first.getAttribute("href"), last && last.getAttribute("href")].join("|")
}

function isDisabled(element) {
    return element.disabled === true || element.getAttribute("aria-disabled") === "true"
}

function isChecked(element) {
    return !!element && (element.checked === true || element.getAttribute("aria-checked") === "true")
}

function loadClearState() {
    try {
        let raw = sessionStorage.getItem(CLEAR_STATE_KEY)
        if (!raw) return null
        let state = JSON.parse(raw)
        if (state && typeof state.listId === "string" && typeof state.updatedAt === "number") {
            return state
        }
    } catch (error) {
        log("❌ Error", "Could not read the clearing state: " + error)
    }
    return null
}

function saveClearState(state) {
    try {
        sessionStorage.setItem(CLEAR_STATE_KEY, JSON.stringify(state))
        return true
    } catch (error) {
        log("❌ Error", "Could not save the clearing state: " + error)
        return false
    }
}

function removeClearState() {
    try {
        sessionStorage.removeItem(CLEAR_STATE_KEY)
    } catch (error) {
        log("❌ Error", "Could not remove the clearing state: " + error)
    }
}

// Saving is refused once the operation was stopped, so a late save can never bring a stopped clear back to life
function persistClearState(state, signal) {
    if (signal.aborted) throw abortError()
    state.updatedAt = Date.now()
    if (!saveClearState(state)) {
        throw new Error("Browser storage is not available, the progress cannot be kept across page reloads.")
    }
}

// Resolves with the truthy result of check() as soon as it has one. Re-checked on every DOM change,
// there is no polling and no fixed delay.
function waitFor(check, what, signal, timeout) {
    return new Promise(function (resolve, reject) {
        if (signal.aborted) {
            reject(abortError())
            return
        }

        let observer = new MutationObserver(test)
        let timer = setTimeout(function () {
            cleanup()
            reject(new StepTimeoutError(what))
        }, timeout)

        function cleanup() {
            observer.disconnect()
            clearTimeout(timer)
            signal.removeEventListener("abort", onAbort)
        }

        function onAbort() {
            cleanup()
            reject(abortError())
        }

        function test() {
            let result
            try {
                result = check()
            } catch (error) {
                cleanup()
                reject(error)
                return
            }
            if (result) {
                cleanup()
                resolve(result)
            }
        }

        signal.addEventListener("abort", onAbort)
        observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true })
        test()
    })
}

function enabledButton(selector) {
    return function () {
        let button = document.querySelector(selector)
        return button !== null && !isDisabled(button) ? button : null
    }
}

function clearClickHandler(event) {
    if (currentOperation === "clear") {
        stopClearing("⏹ Clearing stopped.")
        return
    }
    if (currentOperation !== null || getListItems().length === 0) return

    let confirmed = confirm(
        "Delete ALL items from this list?\n\n" +
            "The list is cleared in batches of up to 250 items and the page reloads between the batches. " +
            "This cannot be undone.\n\n" +
            "You are only asked once. Press 'Stop Clearing' at any time to abort."
    )
    if (!confirmed) return

    let state = {
        listId: getListId(),
        batches: 0,
        deleted: 0,
        stalls: 0,
        lastSignature: null,
        updatedAt: Date.now(),
    }
    if (!saveClearState(state)) {
        setStatus("❌ Cannot clear the list: browser storage is not available, so progress cannot be kept across page reloads.")
        return
    }
    log("Info", "Clearing started")
    startClearing(state)
}

function resumeClearingIfNeeded() {
    let state = loadClearState()
    if (state === null) return

    if (state.listId !== getListId() || Date.now() - state.updatedAt > CLEAR_STATE_MAX_AGE) {
        removeClearState()
        return
    }

    log("Info", `Resuming clearing (batch ${state.batches + 1})`)
    startClearing(state)
}

function startClearing(state) {
    currentOperation = "clear"
    clearController = new AbortController()
    let signal = clearController.signal
    updateControls()
    setStatus(`Clearing the list... ${state.deleted} items deleted so far.`)

    runClearBatch(state, signal).catch(function (error) {
        if (error && error.name === "AbortError") return // the user stopped it, already handled
        failClearing(error)
    })
}

async function runClearBatch(state, signal) {
    // 1. Wait for the items of this page. None showing up after a reload means the list is empty.
    try {
        await waitFor(() => getListItems().length > 0, "the list items", signal, EMPTY_LIST_TIMEOUT)
    } catch (error) {
        if (error.name !== "StepTimeoutError") throw error
        finishClearing(state)
        return
    }

    // 2. Make sure the previous batch really removed something, otherwise we would reload forever
    let signature = getListSignature()
    state.stalls = signature === state.lastSignature ? state.stalls + 1 : 0
    if (state.stalls >= MAX_STALLED_BATCHES) {
        throw new Error("The same items are still in the list after reloading, nothing is being deleted.")
    }
    state.lastSignature = signature
    persistClearState(state, signal)

    let batch = state.batches + 1
    let itemsAtStart = getListItems().length
    setStatus(`Clearing batch ${batch}: selecting ${itemsAtStart} items... (${state.deleted} deleted so far)`)

    // 3. Select all. An already checked checkbox must not be clicked, that would unselect everything.
    let selectAll = await waitFor(() => document.querySelector(SELECTORS.selectAll), "the select all checkbox", signal, STEP_TIMEOUT)
    if (!isChecked(selectAll)) selectAll.click()
    if ("checked" in selectAll) {
        await waitFor(() => isChecked(document.querySelector(SELECTORS.selectAll)), "the items to be selected", signal, STEP_TIMEOUT)
    }

    // 4. Delete button, then the confirmation button of the dialog it opens
    let deleteButton = await waitFor(enabledButton(SELECTORS.deleteItems), "the delete button", signal, STEP_TIMEOUT)
    deleteButton.click()
    let confirmButton = await waitFor(enabledButton(SELECTORS.confirmDelete), "the delete confirmation button", signal, STEP_TIMEOUT)

    setStatus(`Clearing batch ${batch}: deleting... (${state.deleted} deleted so far)`)
    let countBefore = getListItems().length || itemsAtStart
    confirmButton.click()

    // 5. The batch is done when the dialog is closed and the items left the page
    try {
        await waitFor(
            () => document.querySelector(SELECTORS.confirmDelete) === null && (getListItems().length < countBefore || getListItems().length === 0),
            "the items to be deleted",
            signal,
            STEP_TIMEOUT
        )
    } catch (error) {
        // Some pages keep showing stale items after a delete. If the dialog is closed the delete went through.
        if (error.name !== "StepTimeoutError" || document.querySelector(SELECTORS.confirmDelete) !== null) throw error
    }

    // 6. Remember the progress and go on with the next batch of items by reloading the page
    state.batches = batch
    state.deleted += countBefore
    persistClearState(state, signal)
    setStatus(`Batch ${batch} done. ${state.deleted} items deleted so far. Reloading for the next batch...`)
    log("Info", `Batch ${batch} done (${state.deleted} deleted so far). Reloading...`)
    if (signal.aborted) throw abortError()
    location.reload()
}

function finishClearing(state) {
    removeClearState()
    currentOperation = null
    clearController = null
    updateControls()
    setStatus(`✅ Clearing finished. ${state.deleted} items deleted in ${state.batches} batches.`)
    log("Info", `Clearing finished, ${state.deleted} items deleted`)
}

function stopClearing(message) {
    if (clearController !== null) clearController.abort()
    removeClearState()
    currentOperation = null
    clearController = null
    updateControls()
    setStatus(message)
    log("Info", message)
}

function failClearing(error) {
    let message = error && error.message ? error.message : String(error)
    log("❌ Error", message)
    stopClearing("❌ Clearing stopped: " + message)
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

function initialize() {
    syncUI()
    new MutationObserver(onDocumentMutations).observe(document.documentElement, { childList: true, subtree: true })
    resumeClearingIfNeeded()
}

if (/^https:\/\/(www.)?imdb.com\/list\/ls[0-9]+\/edit/.test(document.location)) {
    initialize()
}
